import { decryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import {
  buildSmsAdapter,
  dispatchMarketingText,
  dispatchOtp,
  dispatchText,
  sanitizeSmsErrorMessage,
  type DispatchTarget,
  type SmsCredentials,
  type SmsProviderRow,
  SmsSendError,
} from '@directora/messaging';
import { appEnv } from '../auth/runtime-env';

export class SmsNotConfiguredError extends Error {
  constructor() {
    super('ارسال پیامک تنظیم نشده است');
    this.name = 'SmsNotConfiguredError';
  }
}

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

function isProduction() {
  return appEnv() === 'production';
}

function decryptCredentials(row: { credentialsEnc: string; credentialsKeyId: string }): SmsCredentials {
  const keys = encryption();
  if (!keys) return {};
  try {
    const plain = decryptSecret(
      { keyId: row.credentialsKeyId, ciphertext: row.credentialsEnc },
      keys.key,
    );
    const parsed = JSON.parse(plain) as SmsCredentials;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function toProviderRow(row: {
  id: string;
  adapter: string;
  label: string;
  isActive: boolean;
  priority: number;
  useAsFallback: boolean;
  serviceLine: string | null;
  otpTemplate: string | null;
  settingsJson: unknown;
  verifiedAt: Date | null;
}): SmsProviderRow {
  return {
    id: row.id,
    adapter: row.adapter as SmsProviderRow['adapter'],
    label: row.label,
    isActive: row.isActive,
    priority: row.priority,
    useAsFallback: row.useAsFallback,
    serviceLine: row.serviceLine,
    otpTemplate: row.otpTemplate,
    settingsJson:
      row.settingsJson && typeof row.settingsJson === 'object'
        ? (row.settingsJson as Record<string, unknown>)
        : {},
  };
}

async function loadDbProviders() {
  const client = db();
  if (!client) return [];
  return client.smsProviderConfig.findMany({
    where: { isActive: true },
    orderBy: { priority: 'asc' },
  });
}

function envProviderChain(): DispatchTarget[] {
  const provider = process.env.SMS_PROVIDER?.trim();
  if (!provider || provider === 'console') return [];
  const apiKey = process.env.SMS_API_KEY?.trim() || process.env.KAVENEGAR_API_KEY?.trim();
  const otpTemplate = process.env.SMS_OTP_TEMPLATE?.trim() || null;
  const serviceLine = process.env.SMS_SENDER?.trim() || null;
  if (provider === 'kavenegar' && apiKey) {
    const adapter = buildSmsAdapter(
      {
        id: 'env-kavenegar',
        adapter: 'kavenegar',
        label: 'env:kavenegar',
        isActive: true,
        priority: 0,
        useAsFallback: false,
        serviceLine,
        otpTemplate,
        settingsJson: {},
      },
      { apiKey },
      { isProduction: isProduction(), verifiedAt: new Date() },
    );
    return [
      {
        providerId: 'env-kavenegar',
        adapter,
        serviceLine,
        otpTemplate,
        isPrimary: true,
      },
    ];
  }
  if (provider === 'ippanel' && apiKey) {
    const adapter = buildSmsAdapter(
      {
        id: 'env-ippanel',
        adapter: 'ippanel',
        label: 'env:ippanel',
        isActive: true,
        priority: 0,
        useAsFallback: false,
        serviceLine,
        otpTemplate,
        settingsJson: {},
      },
      { apiKey },
      { isProduction: isProduction(), verifiedAt: new Date() },
    );
    return [
      {
        providerId: 'env-ippanel',
        adapter,
        serviceLine,
        otpTemplate,
        isPrimary: true,
      },
    ];
  }
  if (provider === 'smsir' && apiKey) {
    const adapter = buildSmsAdapter(
      {
        id: 'env-smsir',
        adapter: 'smsir',
        label: 'env:smsir',
        isActive: true,
        priority: 0,
        useAsFallback: false,
        serviceLine,
        otpTemplate,
        settingsJson: {},
      },
      { apiKey },
      { isProduction: isProduction(), verifiedAt: new Date() },
    );
    return [
      {
        providerId: 'env-smsir',
        adapter,
        serviceLine,
        otpTemplate,
        isPrimary: true,
      },
    ];
  }
  return [];
}

export async function buildDispatchChain(): Promise<DispatchTarget[]> {
  const rows = await loadDbProviders();
  const production = isProduction();
  const chain: DispatchTarget[] = [];
  if (rows.length === 0) return envProviderChain();
  const sorted = [...rows].sort((a, b) => a.priority - b.priority);
  const primary = sorted[0];
  if (!primary) return envProviderChain();
  const fallbacks = sorted.slice(1).filter((row) => row.useAsFallback);
  const pool = [primary, ...fallbacks];
  for (const row of pool) {
    try {
      const mapped = toProviderRow(row);
      const adapter = buildSmsAdapter(mapped, decryptCredentials(row), {
        isProduction: production,
        verifiedAt: row.verifiedAt,
      });
      chain.push({
        providerId: row.id,
        adapter,
        serviceLine: row.serviceLine,
        adsLine: row.adsLine,
        adsAutoAppendsOptOut: row.adsAutoAppendsOptOut,
        otpTemplate: row.otpTemplate,
        isPrimary: row.id === primary.id,
      });
    } catch {
      // skip misconfigured row
    }
  }
  return chain.length > 0 ? chain : envProviderChain();
}

export async function hasActiveSmsProvider(): Promise<boolean> {
  return (await buildDispatchChain()).length > 0;
}

async function writeSmsLog(input: {
  providerId: string | null;
  kind: 'OTP' | 'TEST' | 'SERVICE' | 'MARKETING';
  toE164: string;
  status: 'QUEUED' | 'SENT' | 'FAILED';
  providerMessageId?: string;
  errorMessage?: string;
  eventKey?: string;
}) {
  const client = db();
  if (!client) return;
  const now = new Date();
  await client.smsMessage.create({
    data: {
      providerId: input.providerId,
      kind: input.kind,
      toE164: input.toE164,
      status: input.status,
      providerMessageId: input.providerMessageId ?? null,
      errorMessage: input.errorMessage ?? null,
      eventKey: input.eventKey ?? null,
      sentAt: input.status === 'SENT' ? now : null,
    },
  });
}

export async function sendOtpThroughDispatcher(phoneE164: string, code: string) {
  const chain = await buildDispatchChain();
  if (chain.length === 0) throw new SmsNotConfiguredError();
  try {
    const { result, providerId } = await dispatchOtp(chain, phoneE164, code);
    await writeSmsLog({
      providerId: providerId.startsWith('env-') ? null : providerId,
      kind: 'OTP',
      toE164: phoneE164,
      status: 'SENT',
      ...(result.providerMessageId ? { providerMessageId: result.providerMessageId } : {}),
      eventKey: 'auth.otp',
    });
  } catch (error) {
    const message =
      error instanceof SmsSendError
        ? sanitizeSmsErrorMessage(error.message)
        : error instanceof Error
          ? sanitizeSmsErrorMessage(error.message)
          : 'ارسال پیامک ناموفق بود';
    await writeSmsLog({
      providerId: null,
      kind: 'OTP',
      toE164: phoneE164,
      status: 'FAILED',
      errorMessage: message,
      eventKey: 'auth.otp',
    });
    throw error instanceof SmsSendError ? error : new SmsSendError(message);
  }
}

export async function sendTestSms(input: {
  phoneE164: string;
  mode: 'otp' | 'text';
  providerId: string;
  text?: string;
}) {
  const client = db();
  if (!client) throw new SmsSendError('ذخیره ممکن نشد');
  const row = await client.smsProviderConfig.findUnique({ where: { id: input.providerId } });
  if (!row) throw new SmsSendError('درگاه پیدا نشد');
  const mapped = toProviderRow(row);
  const adapter = buildSmsAdapter(mapped, decryptCredentials(row), {
    isProduction: isProduction(),
    verifiedAt: row.verifiedAt,
  });
  const target: DispatchTarget = {
    providerId: row.id,
    adapter,
    serviceLine: row.serviceLine,
    otpTemplate: row.otpTemplate,
    isPrimary: true,
  };
  const code = '123456';
  try {
    const result =
      input.mode === 'otp'
        ? await dispatchOtp([target], input.phoneE164, code)
        : await dispatchText(
            [target],
            input.phoneE164,
            input.text ?? 'پیام آزمایشی دایرکتورا',
          );
    await client.smsProviderConfig.update({
      where: { id: row.id },
      data: { lastTestAt: new Date(), lastTestOk: true },
    });
    await writeSmsLog({
      providerId: row.id,
      kind: 'TEST',
      toE164: input.phoneE164,
      status: 'SENT',
      ...(result.result.providerMessageId
        ? { providerMessageId: result.result.providerMessageId }
        : {}),
      eventKey: 'admin.sms.test',
    });
    return { ok: true as const, providerMessageId: result.result.providerMessageId };
  } catch (error) {
    const message =
      error instanceof SmsSendError ? sanitizeSmsErrorMessage(error.message) : 'ارسال آزمایشی ناموفق بود';
    await client.smsProviderConfig.update({
      where: { id: row.id },
      data: { lastTestAt: new Date(), lastTestOk: false },
    });
    await writeSmsLog({
      providerId: row.id,
      kind: 'TEST',
      toE164: input.phoneE164,
      status: 'FAILED',
      errorMessage: message,
      eventKey: 'admin.sms.test',
    });
    throw new SmsSendError(message);
  }
}

export async function sendMarketingSms(
  phoneE164: string,
  text: string,
  meta?: { campaignId?: string; kind?: 'MARKETING' | 'TEST' },
) {
  const chain = (await buildDispatchChain()).filter((target) => Boolean(target.adsLine));
  if (chain.length === 0) throw new SmsSendError('خط تبلیغاتی تنظیم نشده است', { retriable: false });
  const client = db();
  const optOut = client ? await client.smsOptOut.findUnique({ where: { phoneE164 } }) : null;
  if (optOut) throw new SmsSendError('این شماره عضویت تبلیغاتی را لغو کرده است', { retriable: false });
  try {
    const { result, providerId } = await dispatchMarketingText(chain, phoneE164, text);
    await writeSmsLog({
      providerId: providerId.startsWith('env-') ? null : providerId,
      kind: meta?.kind ?? 'MARKETING',
      toE164: phoneE164,
      status: 'SENT',
      ...(result.providerMessageId ? { providerMessageId: result.providerMessageId } : {}),
      eventKey: meta?.campaignId ? `campaign:${meta.campaignId}` : 'marketing.sms',
    });
    return { ok: true as const, providerMessageId: result.providerMessageId };
  } catch (error) {
    const message =
      error instanceof SmsSendError ? sanitizeSmsErrorMessage(error.message) : 'ارسال پیامک ناموفق بود';
    await writeSmsLog({
      providerId: null,
      kind: meta?.kind ?? 'MARKETING',
      toE164: phoneE164,
      status: 'FAILED',
      errorMessage: message,
      eventKey: meta?.campaignId ? `campaign:${meta.campaignId}` : 'marketing.sms',
    });
    throw error instanceof SmsSendError ? error : new SmsSendError(message);
  }
}