import { decryptSecret, encryptSecret, normalizeSmsParamName } from '@directora/core';
import { getPrisma } from '@directora/db';
import { adapterCatalog, maskPhoneE164, smsAdapterImplemented } from '@directora/messaging';
import { writeAudit } from './audit';
import { sendTestSms } from '../messaging/sms-runtime';
import { getRedis } from '../auth/redis';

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

const ADAPTERS_NEEDING_API_KEY = new Set(['ippanel', 'smsir', 'kavenegar']);

function apiKeyFromCreds(creds: Record<string, string>) {
  return (creds.apiKey ?? creds.token ?? '').trim();
}

function validateLines(serviceLine: string | null | undefined, adsLine: string | null | undefined) {
  const service = serviceLine?.trim() || '';
  const ads = adsLine?.trim() || '';
  if (service && ads && service === ads) {
    return 'خط تبلیغاتی نباید با خط خدماتی یکسان باشد';
  }
  return null;
}

function mergeOtpParamInSettings(
  adapter: string,
  base: Record<string, unknown>,
  otpParamName?: string,
): { settings: Record<string, unknown> } | { error: string } {
  if (otpParamName === undefined) return { settings: base };
  if (adapter !== 'ippanel' && adapter !== 'smsir') return { settings: base };
  const norm = normalizeSmsParamName(otpParamName);
  if (!norm.ok) return { error: norm.error };
  return { settings: { ...base, otpParamName: norm.name } };
}

export function listSmsProviderCatalog() {
  return adapterCatalog;
}

export async function listSmsProviders() {
  const client = db();
  if (!client) return null;
  const rows = await client.smsProviderConfig.findMany({ orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] });
  return rows.map((row) => ({
    id: row.id,
    adapter: row.adapter,
    label: row.label,
    isActive: row.isActive,
    priority: row.priority,
    useAsFallback: row.useAsFallback,
    serviceLine: row.serviceLine,
    adsLine: row.adsLine,
    otpTemplate: row.otpTemplate,
    adsAutoAppendsOptOut: row.adsAutoAppendsOptOut,
    pricePerPartRial: row.pricePerPartRial,
    settingsJson: row.settingsJson,
    verifiedAt: row.verifiedAt?.toISOString() ?? null,
    lastTestAt: row.lastTestAt?.toISOString() ?? null,
    lastTestOk: row.lastTestOk,
    lastBalance: row.lastBalance,
    lastBalanceAt: row.lastBalanceAt?.toISOString() ?? null,
    hasCredentials: Boolean(row.credentialsEnc),
    implemented: smsAdapterImplemented(row.adapter),
  }));
}

type ProviderInput = {
  adapter: string;
  label: string;
  isActive?: boolean;
  priority?: number;
  useAsFallback?: boolean;
  serviceLine?: string | null;
  adsLine?: string | null;
  otpTemplate?: string | null;
  adsAutoAppendsOptOut?: boolean;
  pricePerPartRial?: number | null;
  settingsJson?: Record<string, unknown>;
  credentials?: Record<string, string>;
  markVerified?: boolean;
};

export async function createSmsProvider(actorUserId: string, body: ProviderInput) {
  if (!smsAdapterImplemented(body.adapter)) {
    return { ok: false as const, status: 400, error: 'این سرویس‌دهنده هنوز قابل استفاده نیست' };
  }
  const lineError = validateLines(body.serviceLine, body.adsLine);
  if (lineError) return { ok: false as const, status: 400, error: lineError };
  const keys = encryption();
  const client = db();
  if (!keys || !client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  const creds = body.credentials ?? {};
  if (ADAPTERS_NEEDING_API_KEY.has(body.adapter) && !apiKeyFromCreds(creds)) {
    return {
      ok: false as const,
      status: 400,
      error:
        body.adapter === 'ippanel'
          ? 'توکن IPPanel تنظیم نشده است'
          : 'کلید API یا توکن خالی است',
    };
  }
  const rawSettings =
    body.settingsJson && typeof body.settingsJson === 'object'
      ? (body.settingsJson as Record<string, unknown>)
      : {};
  const otpParamRaw =
    typeof rawSettings.otpParamName === 'string' ? rawSettings.otpParamName : undefined;
  const settingsMerge = mergeOtpParamInSettings(body.adapter, rawSettings, otpParamRaw);
  if ('error' in settingsMerge) return { ok: false as const, status: 400, error: settingsMerge.error };
  const encrypted = encryptSecret(JSON.stringify(creds), keys.key, keys.keyId);
  const row = await client.smsProviderConfig.create({
    data: {
      adapter: body.adapter,
      label: body.label.trim().slice(0, 80) || body.adapter,
      isActive: body.isActive ?? false,
      priority: body.priority ?? 0,
      useAsFallback: body.useAsFallback ?? true,
      serviceLine: body.serviceLine?.trim() || null,
      adsLine: body.adsLine?.trim() || null,
      otpTemplate: body.otpTemplate?.trim() || null,
      adsAutoAppendsOptOut: body.adsAutoAppendsOptOut ?? true,
      pricePerPartRial: body.pricePerPartRial ?? null,
      settingsJson: settingsMerge.settings as object,
      credentialsEnc: encrypted.ciphertext,
      credentialsKeyId: encrypted.keyId,
      verifiedAt: body.markVerified ? new Date() : null,
    },
  });
  await writeAudit({
    actorUserId,
    action: 'sms.provider.create',
    targetType: 'sms_provider',
    targetId: row.id,
    meta: { adapter: row.adapter, label: row.label },
  });
  return { ok: true as const, data: { id: row.id } };
}

export async function updateSmsProvider(actorUserId: string, id: string, body: ProviderInput) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  const existing = await client.smsProviderConfig.findUnique({ where: { id } });
  if (!existing) return { ok: false as const, status: 404, error: 'درگاه پیدا نشد' };
  const adapter = existing.adapter;
  const nextServiceLine =
    body.serviceLine !== undefined ? body.serviceLine?.trim() || null : existing.serviceLine;
  const nextAdsLine = body.adsLine !== undefined ? body.adsLine?.trim() || null : existing.adsLine;
  const lineError = validateLines(nextServiceLine, nextAdsLine);
  if (lineError) return { ok: false as const, status: 400, error: lineError };
  const keys = encryption();
  let credentialsEnc = existing.credentialsEnc;
  let credentialsKeyId = existing.credentialsKeyId;
  if (body.credentials && keys) {
    const prev = decryptStoredCredentials(existing);
    const next: Record<string, string> = { ...prev };
    const incomingKey = apiKeyFromCreds(body.credentials);
    if (incomingKey) {
      if (body.credentials.apiKey !== undefined) next.apiKey = incomingKey;
      else if (body.credentials.token !== undefined) next.token = incomingKey;
    }
    if (ADAPTERS_NEEDING_API_KEY.has(adapter) && !apiKeyFromCreds(next)) {
      return {
        ok: false as const,
        status: 400,
        error: adapter === 'ippanel' ? 'توکن IPPanel تنظیم نشده است' : 'کلید API یا توکن خالی است',
      };
    }
    const encrypted = encryptSecret(JSON.stringify(next), keys.key, keys.keyId);
    credentialsEnc = encrypted.ciphertext;
    credentialsKeyId = encrypted.keyId;
  } else if (ADAPTERS_NEEDING_API_KEY.has(adapter) && !existing.credentialsEnc) {
    return {
      ok: false as const,
      status: 400,
      error: adapter === 'ippanel' ? 'توکن IPPanel تنظیم نشده است' : 'کلید API یا توکن خالی است',
    };
  }
  const existingSettings =
    existing.settingsJson && typeof existing.settingsJson === 'object'
      ? (existing.settingsJson as Record<string, unknown>)
      : {};
  const incomingSettings =
    body.settingsJson && typeof body.settingsJson === 'object'
      ? (body.settingsJson as Record<string, unknown>)
      : {};
  const otpParamRaw =
    typeof incomingSettings.otpParamName === 'string'
      ? incomingSettings.otpParamName
      : typeof existingSettings.otpParamName === 'string'
        ? existingSettings.otpParamName
        : undefined;
  const settingsMerge = mergeOtpParamInSettings(adapter, { ...existingSettings, ...incomingSettings }, otpParamRaw);
  if ('error' in settingsMerge) return { ok: false as const, status: 400, error: settingsMerge.error };
  const row = await client.smsProviderConfig.update({
    where: { id },
    data: {
      label: body.label?.trim().slice(0, 80) ?? existing.label,
      isActive: body.isActive ?? existing.isActive,
      priority: body.priority ?? existing.priority,
      useAsFallback: body.useAsFallback ?? existing.useAsFallback,
      serviceLine: nextServiceLine,
      adsLine: nextAdsLine,
      otpTemplate: body.otpTemplate !== undefined ? body.otpTemplate?.trim() || null : existing.otpTemplate,
      adsAutoAppendsOptOut: body.adsAutoAppendsOptOut ?? existing.adsAutoAppendsOptOut,
      pricePerPartRial: body.pricePerPartRial ?? existing.pricePerPartRial,
      settingsJson: settingsMerge.settings as object,
      credentialsEnc,
      credentialsKeyId,
      verifiedAt: body.markVerified ? new Date() : existing.verifiedAt,
    },
  });
  await writeAudit({
    actorUserId,
    action: 'sms.provider.update',
    targetType: 'sms_provider',
    targetId: row.id,
  });
  return { ok: true as const, data: { id: row.id } };
}

export async function deleteSmsProvider(actorUserId: string, id: string) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'حذف ممکن نشد' };
  await client.smsProviderConfig.delete({ where: { id } });
  await writeAudit({
    actorUserId,
    action: 'sms.provider.delete',
    targetType: 'sms_provider',
    targetId: id,
  });
  return { ok: true as const, data: { deleted: true } };
}

export async function reorderSmsProviders(actorUserId: string, orderedIds: string[]) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  await client.$transaction(
    orderedIds.map((id, index) =>
      client.smsProviderConfig.update({ where: { id }, data: { priority: index } }),
    ),
  );
  await writeAudit({
    actorUserId,
    action: 'sms.provider.reorder',
    targetType: 'sms_provider',
    meta: { orderedIds },
  });
  return { ok: true as const, data: { saved: orderedIds.length } };
}

async function assertTestRateLimit(adminId: string) {
  const client = await getRedis().catch(() => null);
  if (!client) return;
  const key = `sms:test:admin:${adminId}`;
  const count = await client.incr(key);
  if (count === 1) await client.expire(key, 3600);
  if (count > 5) throw new Error('سقف تست پیامک در ساعت پر شده است');
}

export async function runSmsProviderTest(actorUserId: string, id: string, phoneE164: string, mode: 'otp' | 'text') {
  await assertTestRateLimit(actorUserId);
  try {
    const result = await sendTestSms({ providerId: id, phoneE164, mode });
    await writeAudit({
      actorUserId,
      action: 'sms.provider.test',
      targetType: 'sms_provider',
      targetId: id,
      meta: { mode, phone: maskPhoneE164(phoneE164) },
    });
    return { ok: true as const, data: result };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'ارسال آزمایشی ناموفق بود';
    return { ok: false as const, status: 400, error: message };
  }
}

export async function listSmsLogs(query: {
  page: number;
  kind?: string;
  status?: string;
}) {
  const client = db();
  if (!client) return null;
  const take = 30;
  const where: Record<string, unknown> = {};
  if (query.kind) where.kind = query.kind;
  if (query.status) where.status = query.status;
  const [rows, total] = await Promise.all([
    client.smsMessage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * take,
      take,
      include: { provider: { select: { label: true, adapter: true } } },
    }),
    client.smsMessage.count({ where }),
  ]);
  return {
    total,
    page: query.page,
    logs: rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      status: row.status,
      toMasked: maskPhoneE164(row.toE164),
      providerLabel: row.provider?.label ?? '—',
      providerMessageId: row.providerMessageId,
      errorMessage: row.errorMessage,
      createdAt: row.createdAt.toISOString(),
      sentAt: row.sentAt?.toISOString() ?? null,
    })),
  };
}