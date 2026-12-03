import { decryptSecret, normalizeSmsParamName } from '@directora/core';
import { getPrisma } from '@directora/db';
import {
  buildSmsAdapter,
  dispatchOtp,
  dispatchText,
  sanitizeSmsErrorMessage,
  type SmsParamMapEntry,
  type SmsProviderRow,
  SmsSendError,
} from '@directora/messaging';
import type { DispatchTarget } from '@directora/messaging';
import { appEnv } from '../auth/runtime-env';
import { normalizeIranMobile } from '../auth/phone';
import {
  issueDraftTestReceipt,
  smsConnectionFingerprint,
  type SmsConnectionSnapshot,
} from '../admin/sms-provider-connection';
import { writeSmsLog } from './sms-runtime';

const ADAPTERS_NEEDING_API_KEY = new Set(['ippanel', 'smsir', 'kavenegar']);

export type DraftProviderTestInput = {
  adapter: string;
  credentials?: Record<string, string>;
  serviceLine?: string | null;
  adsLine?: string | null;
  otpTemplate?: string | null;
  settingsJson?: Record<string, unknown>;
  phone: string;
  mode?: 'otp' | 'text';
  /** When editing a saved row, merge stored API key if the form key is empty */
  existingProviderId?: string;
};

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function encryption() {
  const key = process.env.ENCRYPTION_KEY;
  const keyId = process.env.ENCRYPTION_KEY_ID;
  if (!key || !keyId) return null;
  return { key, keyId };
}

function decryptStoredCredentials(row: {
  credentialsEnc: string;
  credentialsKeyId: string;
}): Record<string, string> {
  const keys = encryption();
  if (!keys || !row.credentialsEnc) return {};
  try {
    const plain = decryptSecret(
      { keyId: row.credentialsKeyId, ciphertext: row.credentialsEnc },
      keys.key,
    );
    const parsed = JSON.parse(plain) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function resolveDraftCredentials(
  input: DraftProviderTestInput,
): Promise<Record<string, string>> {
  const fromBody = input.credentials ?? {};
  if (apiKeyFromCreds(fromBody)) return fromBody;
  if (!input.existingProviderId) return fromBody;
  const client = db();
  if (!client) return fromBody;
  const row = await client.smsProviderConfig.findUnique({ where: { id: input.existingProviderId } });
  if (!row) return fromBody;
  return decryptStoredCredentials(row);
}

function isProduction() {
  return appEnv() === 'production';
}

function apiKeyFromCreds(creds: Record<string, string>) {
  return (creds.apiKey ?? creds.token ?? '').trim();
}

function otpParamMapFromSettings(
  adapter: string,
  settings: Record<string, unknown>,
): Record<string, SmsParamMapEntry> | undefined {
  const raw = settings.otpParamName;
  const name = typeof raw === 'string' ? raw.trim() : '';
  if (adapter === 'smsir') {
    return { code: { param: name || 'Code', type: 'string' } };
  }
  if (adapter === 'ippanel') {
    return { code: { param: name || 'code', type: 'number' } };
  }
  if (name) return { code: { param: name, type: 'string' } };
  return undefined;
}

export function destinationConflictsServiceLine(phoneE164: string, serviceLine: string | null | undefined) {
  if (!serviceLine?.trim()) return false;
  const line = serviceLine.trim();
  const lineNorm = normalizeIranMobile(line);
  if (lineNorm && phoneE164 === lineNorm) return true;
  const destDigits = phoneE164.replace(/\D/g, '');
  const lineDigits = line.replace(/\D/g, '');
  return destDigits.length > 0 && destDigits === lineDigits;
}

function validateDraftFields(input: DraftProviderTestInput): { ok: true } | { ok: false; status: number; error: string } {
  const adapter = input.adapter?.trim();
  if (!adapter) return { ok: false, status: 400, error: 'سرویس‌دهنده نامعتبر است' };
  const creds = input.credentials ?? {};
  if (ADAPTERS_NEEDING_API_KEY.has(adapter) && !apiKeyFromCreds(creds)) {
    return {
      ok: false,
      status: 400,
      error: adapter === 'ippanel' ? 'توکن IPPanel تنظیم نشده است' : 'کلید API یا توکن خالی است',
    };
  }
  const mode = input.mode ?? 'otp';
  const service = input.serviceLine?.trim() || '';
  if (!service) {
    return { ok: false, status: 400, error: 'خط خدماتی الزامی است' };
  }
  if (mode === 'otp' && !(input.otpTemplate?.trim())) {
    return { ok: false, status: 400, error: 'کد پترن OTP الزامی است' };
  }
  const settings =
    input.settingsJson && typeof input.settingsJson === 'object'
      ? input.settingsJson
      : {};
  if (adapter === 'ippanel' || adapter === 'smsir') {
    const raw =
      typeof settings.otpParamName === 'string'
        ? settings.otpParamName
        : adapter === 'ippanel'
          ? 'code'
          : 'Code';
    const norm = normalizeSmsParamName(raw);
    if (!norm.ok) return { ok: false, status: 400, error: norm.error };
  }
  const ads = input.adsLine?.trim() || '';
  if (ads && service && ads === service) {
    return { ok: false, status: 400, error: 'خط تبلیغاتی نباید با خط خدماتی یکسان باشد' };
  }
  return { ok: true };
}

export function draftConnectionSnapshot(
  input: DraftProviderTestInput,
  resolvedCredentials?: Record<string, string>,
): SmsConnectionSnapshot | null {
  const adapter = input.adapter?.trim();
  if (!adapter) return null;
  const creds = resolvedCredentials ?? input.credentials ?? {};
  const settings =
    input.settingsJson && typeof input.settingsJson === 'object'
      ? input.settingsJson
      : {};
  let otpParamName = '';
  if (adapter === 'ippanel' || adapter === 'smsir') {
    const raw =
      typeof settings.otpParamName === 'string'
        ? settings.otpParamName
        : adapter === 'ippanel'
          ? 'code'
          : 'Code';
    const norm = normalizeSmsParamName(raw);
    if (!norm.ok) return null;
    otpParamName = norm.name;
  }
  return {
    adapter,
    apiKey: apiKeyFromCreds(creds),
    serviceLine: input.serviceLine?.trim() || '',
    otpTemplate: input.otpTemplate?.trim() || '',
    otpParamName,
    adsLine: input.adsLine?.trim() || '',
  };
}

export async function testSmsProviderDraft(
  actorUserId: string,
  input: DraftProviderTestInput,
): Promise<
  | { ok: true; draftTestId: string; providerMessageId?: string }
  | { ok: false; status: number; error: string }
> {
  const validated = validateDraftFields(input);
  if (!validated.ok) return validated;

  const credentials = await resolveDraftCredentials(input);
  const credsForValidate = { ...input.credentials, ...credentials };
  const keyCheck = validateDraftFields({ ...input, credentials: credsForValidate });
  if (!keyCheck.ok) return keyCheck;

  const phone = normalizeIranMobile(input.phone);
  if (!phone) {
    return { ok: false, status: 400, error: 'شماره مقصد معتبر نیست' };
  }
  if (destinationConflictsServiceLine(phone, input.serviceLine)) {
    return { ok: false, status: 400, error: 'شمارهٔ خط خدماتی را به‌عنوان مقصد تست نزنید' };
  }

  const snapshot = draftConnectionSnapshot(input, credentials);
  if (!snapshot) {
    return { ok: false, status: 400, error: 'مقادیر اتصال نامعتبر است' };
  }

  const settings =
    input.settingsJson && typeof input.settingsJson === 'object'
      ? ({ ...input.settingsJson, otpParamName: snapshot.otpParamName } as Record<string, unknown>)
      : snapshot.otpParamName
        ? { otpParamName: snapshot.otpParamName }
        : {};

  const row: SmsProviderRow = {
    id: 'draft',
    adapter: snapshot.adapter as SmsProviderRow['adapter'],
    label: 'draft',
    isActive: true,
    priority: 0,
    useAsFallback: false,
    serviceLine: snapshot.serviceLine || null,
    otpTemplate: snapshot.otpTemplate || null,
    settingsJson: settings,
  };

  const adapter = buildSmsAdapter(
    row,
    credentials,
    { isProduction: isProduction(), verifiedAt: null },
  );
  const otpParamMap = otpParamMapFromSettings(snapshot.adapter, settings);
  const target: DispatchTarget = {
    providerId: 'draft',
    adapter,
    serviceLine: row.serviceLine,
    otpTemplate: row.otpTemplate,
  ...(otpParamMap ? { otpParamMap } : {}),
    isPrimary: true,
  };

  const mode = input.mode ?? 'otp';
  const code = '123456';
  try {
    const result =
      mode === 'otp'
        ? await dispatchOtp([target], phone, code, {
            isProduction: isProduction(),
            allowConsoleText: false,
          })
        : await dispatchText([target], phone, 'پیام آزمایشی دایرکتورا');

    await writeSmsLog({
      providerId: null,
      kind: 'TEST',
      toE164: phone,
      status: 'SENT',
      ...(result.result.providerMessageId
        ? { providerMessageId: result.result.providerMessageId }
        : {}),
      eventKey: 'admin.sms.draft_test',
    });

    const fingerprint = smsConnectionFingerprint(snapshot);
    const draftTestId = issueDraftTestReceipt(actorUserId, fingerprint);
    if (!draftTestId) {
      return { ok: false, status: 503, error: 'صدور رسید تست ممکن نشد' };
    }
    return {
      ok: true,
      draftTestId,
      ...(result.result.providerMessageId ? { providerMessageId: result.result.providerMessageId } : {}),
    };
  } catch (error) {
    const message =
      error instanceof SmsSendError
        ? sanitizeSmsErrorMessage(error.message)
        : error instanceof Error
          ? sanitizeSmsErrorMessage(error.message)
          : 'ارسال آزمایشی ناموفق بود';
    await writeSmsLog({
      providerId: null,
      kind: 'TEST',
      toE164: phone,
      status: 'FAILED',
      errorMessage: message,
      eventKey: 'admin.sms.draft_test',
    });
    return { ok: false, status: 400, error: message };
  }
}