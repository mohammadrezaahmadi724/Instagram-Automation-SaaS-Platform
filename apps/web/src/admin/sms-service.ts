import { decryptSecret, encryptSecret, normalizeSmsParamName } from '@directora/core';
import { getPrisma } from '@directora/db';
import { adapterCatalog, maskPhoneE164, smsAdapterImplemented } from '@directora/messaging';
import { writeAudit } from './audit';
import { sendTestSms } from '../messaging/sms-runtime';
import { draftConnectionSnapshot, testSmsProviderDraft, type DraftProviderTestInput } from '../messaging/sms-draft-test';
import { getRedis } from '../auth/redis';
import {
  SAVE_WITHOUT_TEST_ERROR,
  smsConnectionFingerprint,
  verifyDraftTestReceipt,
  resolvedOtpParamName,
} from './sms-provider-connection';
import { syncProviderAuthOtpTemplate } from './sms-provider-auth-otp-sync';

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
  draftTestId?: string;
};

function mergedSettingsForSnapshot(
  adapter: string,
  existing: Record<string, unknown>,
  incoming?: Record<string, unknown>,
): Record<string, unknown> {
  const merged = { ...existing, ...(incoming ?? {}) };
  const otpResolved = resolvedOtpParamName(adapter, merged);
  if ('error' in otpResolved) return merged;
  if (adapter === 'ippanel' || adapter === 'smsir') {
    merged.otpParamName = otpResolved.name;
  }
  return merged;
}

function resolveApiKeyForSnapshot(
  adapter: string,
  body: ProviderInput,
  existing?: { credentialsEnc: string; credentialsKeyId: string },
): string {
  const incoming = body.credentials ? apiKeyFromCreds(body.credentials) : '';
  if (incoming) return incoming;
  if (existing) return apiKeyFromCreds(decryptStoredCredentials(existing));
  return '';
}

function connectionSnapshotFromBody(
  adapter: string,
  body: ProviderInput,
  existing?: {
    adapter: string;
    serviceLine: string | null;
    adsLine: string | null;
    otpTemplate: string | null;
    settingsJson: unknown;
    credentialsEnc: string;
    credentialsKeyId: string;
  },
) {
  const settingsExisting =
    existing?.settingsJson && typeof existing.settingsJson === 'object'
      ? (existing.settingsJson as Record<string, unknown>)
      : {};
  const settingsIncoming =
    body.settingsJson && typeof body.settingsJson === 'object' ? body.settingsJson : {};
  const settings = existing
    ? mergedSettingsForSnapshot(adapter, settingsExisting, settingsIncoming)
    : mergedSettingsForSnapshot(adapter, settingsIncoming, undefined);
  return draftConnectionSnapshot({
    adapter,
    credentials: { apiKey: resolveApiKeyForSnapshot(adapter, body, existing) },
    serviceLine:
      body.serviceLine !== undefined ? body.serviceLine : (existing?.serviceLine ?? null),
    adsLine: body.adsLine !== undefined ? body.adsLine : (existing?.adsLine ?? null),
    otpTemplate:
      body.otpTemplate !== undefined ? body.otpTemplate : (existing?.otpTemplate ?? null),
    settingsJson: settings,
    phone: '',
  });
}

function connectionFieldsDirty(
  existing: {
    serviceLine: string | null;
    adsLine: string | null;
    otpTemplate: string | null;
    settingsJson: unknown;
    credentialsEnc: string;
    credentialsKeyId: string;
    adapter: string;
  },
  body: ProviderInput,
): boolean {
  if (body.credentials && apiKeyFromCreds(body.credentials)) return true;
  if (body.serviceLine !== undefined && (body.serviceLine?.trim() || null) !== existing.serviceLine) {
    return true;
  }
  if (body.adsLine !== undefined && (body.adsLine?.trim() || null) !== existing.adsLine) return true;
  if (body.otpTemplate !== undefined && (body.otpTemplate?.trim() || null) !== existing.otpTemplate) {
    return true;
  }
  if (body.settingsJson && typeof body.settingsJson === 'object') {
    const incoming = body.settingsJson.otpParamName;
    if (typeof incoming === 'string') {
      const existingSettings =
        existing.settingsJson && typeof existing.settingsJson === 'object'
          ? (existing.settingsJson as Record<string, unknown>)
          : {};
      const before = resolvedOtpParamName(existing.adapter, existingSettings);
      const after = resolvedOtpParamName(existing.adapter, {
        ...existingSettings,
        otpParamName: incoming,
      });
      if (!('error' in before) && !('error' in after) && before.name !== after.name) return true;
    }
  }
  return false;
}

function assertDraftReceipt(
  actorUserId: string,
  body: ProviderInput,
  snapshot: ReturnType<typeof connectionSnapshotFromBody>,
) {
  if (!snapshot) return { ok: false as const, status: 400, error: 'مقادیر اتصال نامعتبر است' };
  if (!body.draftTestId) {
    return { ok: false as const, status: 400, error: SAVE_WITHOUT_TEST_ERROR };
  }
  const fingerprint = smsConnectionFingerprint(snapshot);
  if (!verifyDraftTestReceipt(actorUserId, body.draftTestId, fingerprint)) {
    return { ok: false as const, status: 400, error: SAVE_WITHOUT_TEST_ERROR };
  }
  return { ok: true as const };
}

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
  const snapshot = connectionSnapshotFromBody(body.adapter, body);
  const receipt = assertDraftReceipt(actorUserId, body, snapshot);
  if (!receipt.ok) return receipt;
  const encrypted = encryptSecret(JSON.stringify(creds), keys.key, keys.keyId);
  const verifiedNow = new Date();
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
      verifiedAt: verifiedNow,
      lastTestAt: verifiedNow,
      lastTestOk: true,
    },
  });
  await syncProviderAuthOtpTemplate(client, row, null);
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
  const dirty = connectionFieldsDirty(existing, body);
  const snapshot = connectionSnapshotFromBody(adapter, body, existing);
  if (dirty) {
    const receipt = assertDraftReceipt(actorUserId, body, snapshot);
    if (!receipt.ok) return receipt;
  }
  const verifiedOnSave = dirty ? new Date() : undefined;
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
      ...(verifiedOnSave
        ? { verifiedAt: verifiedOnSave, lastTestAt: verifiedOnSave, lastTestOk: true }
        : {}),
    },
  });
  await syncProviderAuthOtpTemplate(client, row, {
    otpTemplate: existing.otpTemplate,
    settingsJson: existing.settingsJson,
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
  const existing = await client.smsProviderConfig.findUnique({ where: { id } });
  if (!existing) return { ok: false as const, status: 404, error: 'درگاه پیدا نشد' };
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

export async function assertTestRateLimit(adminId: string) {
  const client = await getRedis().catch(() => null);
  if (!client) return;
  const key = `sms:test:admin:${adminId}`;
  const count = await client.incr(key);
  if (count === 1) await client.expire(key, 3600);
  if (count > 5) throw new Error('سقف تست پیامک در ساعت پر شده است');
}

export async function runSmsProviderDraftTest(actorUserId: string, input: DraftProviderTestInput) {
  try {
    await assertTestRateLimit(actorUserId);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'سقف تست پر شده است';
    return { ok: false as const, status: 429, error: message };
  }
  const result = await testSmsProviderDraft(actorUserId, input);
  if (!result.ok) return result;
  await writeAudit({
    actorUserId,
    action: 'sms.provider.draft_test',
    targetType: 'sms_provider',
    targetId: 'draft',
    meta: { adapter: input.adapter, mode: input.mode ?? 'otp' },
  });
  return result;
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