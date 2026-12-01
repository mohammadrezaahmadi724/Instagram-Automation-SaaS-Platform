import { encryptSecret } from '@directora/core';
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
  const keys = encryption();
  const client = db();
  if (!keys || !client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  const creds = body.credentials ?? {};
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
      settingsJson: (body.settingsJson ?? {}) as object,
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
  const keys = encryption();
  let credentialsEnc = existing.credentialsEnc;
  let credentialsKeyId = existing.credentialsKeyId;
  if (body.credentials && keys) {
    const encrypted = encryptSecret(JSON.stringify(body.credentials), keys.key, keys.keyId);
    credentialsEnc = encrypted.ciphertext;
    credentialsKeyId = encrypted.keyId;
  }
  const row = await client.smsProviderConfig.update({
    where: { id },
    data: {
      label: body.label?.trim().slice(0, 80) ?? existing.label,
      isActive: body.isActive ?? existing.isActive,
      priority: body.priority ?? existing.priority,
      useAsFallback: body.useAsFallback ?? existing.useAsFallback,
      serviceLine: body.serviceLine !== undefined ? body.serviceLine?.trim() || null : existing.serviceLine,
      adsLine: body.adsLine !== undefined ? body.adsLine?.trim() || null : existing.adsLine,
      otpTemplate: body.otpTemplate !== undefined ? body.otpTemplate?.trim() || null : existing.otpTemplate,
      adsAutoAppendsOptOut: body.adsAutoAppendsOptOut ?? existing.adsAutoAppendsOptOut,
      pricePerPartRial: body.pricePerPartRial ?? existing.pricePerPartRial,
      settingsJson: (body.settingsJson ?? existing.settingsJson ?? {}) as object,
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