import { decryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import {
  buildSmsAdapter,
  dispatchMarketingText,
  dispatchOtp,
  dispatchTemplate,
  dispatchText,
  sanitizeSmsErrorMessage,
  SmsTemplateMissingError,
  type DispatchTarget,
  type ProviderEventTemplate,
  type SmsCredentials,
  type SmsParamMapEntry,
  type SmsProviderRow,
  SmsSendError,
} from '@directora/messaging';
import { appEnv, nonProductionRuntime } from '../auth/runtime-env';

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

function parseParamMap(json: unknown): Record<string, SmsParamMapEntry> {
  if (!json || typeof json !== 'object') return {};
  const out: Record<string, SmsParamMapEntry> = {};
  for (const [key, value] of Object.entries(json as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const row = value as { param?: unknown; type?: unknown };
    const param = typeof row.param === 'string' ? row.param.trim() : '';
    const type = row.type === 'number' ? 'number' : 'string';
    if (param) out[key] = { param, type };
  }
  return out;
}

async function loadProviderEventTemplates(eventKey: string): Promise<ProviderEventTemplate[]> {
  const client = db();
  if (!client) return [];
  const rows = await client.smsTemplate.findMany({
    where: { eventKey, isEnabled: true, provider: { isActive: true } },
    include: { provider: { select: { priority: true, isActive: true } } },
    orderBy: { provider: { priority: 'asc' } },
  });
  return rows
    .filter((row) => row.providerTemplateId.trim().length > 0)
    .map((row) => ({
      providerId: row.providerId,
      providerTemplateId: row.providerTemplateId,
      paramMap: parseParamMap(row.paramMap),
    }));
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
      const settings =
        mapped.settingsJson && typeof mapped.settingsJson === 'object'
          ? (mapped.settingsJson as Record<string, unknown>)
          : {};
      const otpParamMap = otpParamMapFromSettings(row.adapter, settings);
      chain.push({
        providerId: row.id,
        adapter,
        serviceLine: row.serviceLine,
        adsLine: row.adsLine,
        adsAutoAppendsOptOut: row.adsAutoAppendsOptOut,
        otpTemplate: row.otpTemplate,
        ...(otpParamMap ? { otpParamMap } : {}),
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

export async function writeSmsLog(input: {
  providerId: string | null;
  kind: 'OTP' | 'TEST' | 'SERVICE' | 'MARKETING';
  toE164: string;
  status: 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED';
  providerMessageId?: string;
  errorMessage?: string;
  errorCode?: string;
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
      errorCode: input.errorCode ?? null,
      eventKey: input.eventKey ?? null,
      sentAt: input.status === 'SENT' ? now : null,
    },
  });
}

export async function dispatchQueuedSms(messageId: string, vars: Record<string, string>) {
  const client = db();
  if (!client) return;
  const message = await client.smsMessage.findUnique({ where: { id: messageId } });
  if (!message || message.status !== 'QUEUED' || !message.eventKey) return;
  const chain = await buildDispatchChain();
  if (chain.length === 0) {
    await client.smsMessage.update({
      where: { id: messageId },
      data: { status: 'FAILED', errorCode: 'no_provider', errorMessage: 'ارسال پیامک تنظیم نشده است' },
    });
    return;
  }
  const templates = await loadProviderEventTemplates(message.eventKey);
  try {
    const send =
      message.eventKey === 'auth.otp'
        ? await dispatchOtp(chain, message.toE164, vars.code ?? '', {
            templates,
            isProduction: isProduction(),
            allowConsoleText: false,
          })
        : await dispatchTemplate(chain, message.toE164, templates, vars);
    await client.smsMessage.update({
      where: { id: messageId },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        providerMessageId: send.result.providerMessageId ?? null,
        providerId: send.providerId.startsWith('env-') ? null : send.providerId,
      },
    });
  } catch (error) {
    const code =
      error instanceof SmsTemplateMissingError
        ? 'no_template'
        : error instanceof SmsSendError
          ? (error.options?.code ?? 'send_failed')
          : 'send_failed';
    const msg =
      error instanceof SmsSendError
        ? sanitizeSmsErrorMessage(error.message)
        : 'ارسال پیامک ناموفق بود';
    await client.smsMessage.update({
      where: { id: messageId },
      data: {
        status: code === 'no_template' && message.eventKey !== 'auth.otp' ? 'SKIPPED' : 'FAILED',
        errorCode: code,
        errorMessage: msg,
      },
    });
    if (error instanceof SmsSendError && error.retriable) throw error;
  }
}

export async function sendOtpThroughDispatcher(phoneE164: string, code: string) {
  const chain = await buildDispatchChain();
  if (chain.length === 0) throw new SmsNotConfiguredError();
  const templates = await loadProviderEventTemplates('auth.otp');
  try {
    const { result, providerId } = await dispatchOtp(chain, phoneE164, code, {
      templates,
      isProduction: isProduction(),
      allowConsoleText: false,
    });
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
    const failProviderId =
      error instanceof SmsSendError && error.options?.providerId && !error.options.providerId.startsWith('env-')
        ? error.options.providerId
        : null;
    const failCode =
      error instanceof SmsSendError ? (error.options?.code ?? 'send_failed') : 'send_failed';
    await writeSmsLog({
      providerId: failProviderId,
      kind: 'OTP',
      toE164: phoneE164,
      status: 'FAILED',
      errorMessage: message,
      errorCode: failCode,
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
  const settings =
    mapped.settingsJson && typeof mapped.settingsJson === 'object'
      ? (mapped.settingsJson as Record<string, unknown>)
      : {};
  const otpParamMap = otpParamMapFromSettings(row.adapter, settings);
  const target: DispatchTarget = {
    providerId: row.id,
    adapter,
    serviceLine: row.serviceLine,
    otpTemplate: row.otpTemplate,
    ...(otpParamMap ? { otpParamMap } : {}),
    isPrimary: true,
  };
  const code = '123456';
  try {
    const result =
      input.mode === 'otp'
        ? await dispatchOtp([target], input.phoneE164, code, {
            templates: await loadProviderEventTemplates('auth.otp'),
            isProduction: isProduction(),
            allowConsoleText: false,
          })
        : await dispatchText(
            [target],
            input.phoneE164,
            input.text ?? 'پیام آزمایشی دایرکتورا',
          );
    await client.smsProviderConfig.update({
      where: { id: row.id },
      data: { lastTestAt: new Date(), lastTestOk: true, verifiedAt: new Date() },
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
      data: { lastTestAt: new Date(), lastTestOk: false, verifiedAt: null },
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