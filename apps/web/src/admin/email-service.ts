import { encryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import { emailAdapterCatalog, emailAdapterImplemented, maskEmail } from '@directora/messaging';
import { writeAudit } from './audit';
import { sendTestEmail } from '../messaging/email-runtime';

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

export function listEmailProviderCatalog() {
  return emailAdapterCatalog;
}

export async function listEmailProviders() {
  const client = db();
  if (!client) return null;
  const rows = await client.emailProviderConfig.findMany({
    orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
  });
  return rows.map((row) => ({
    id: row.id,
    adapter: row.adapter,
    label: row.label,
    isActive: row.isActive,
    priority: row.priority,
    useAsFallback: row.useAsFallback,
    fromEmail: row.fromEmail,
    fromName: row.fromName,
    replyTo: row.replyTo,
    settingsJson: row.settingsJson,
    verifiedAt: row.verifiedAt?.toISOString() ?? null,
    lastTestAt: row.lastTestAt?.toISOString() ?? null,
    lastTestOk: row.lastTestOk,
    hasCredentials: Boolean(row.credentialsEnc),
    implemented: emailAdapterImplemented(row.adapter),
  }));
}

type ProviderInput = {
  adapter: string;
  label: string;
  isActive?: boolean;
  priority?: number;
  useAsFallback?: boolean;
  fromEmail?: string;
  fromName?: string | null;
  replyTo?: string | null;
  settingsJson?: Record<string, unknown>;
  credentials?: Record<string, string>;
  markVerified?: boolean;
};

export async function createEmailProvider(actorUserId: string, body: ProviderInput) {
  if (!emailAdapterImplemented(body.adapter)) {
    return { ok: false as const, status: 400, error: 'این سرویس‌دهنده هنوز قابل استفاده نیست' };
  }
  const fromEmail = body.fromEmail?.trim();
  if (!fromEmail) return { ok: false as const, status: 400, error: 'ایمیل فرستنده لازم است' };
  const keys = encryption();
  const client = db();
  if (!keys || !client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  const creds = body.credentials ?? {};
  const encrypted = encryptSecret(JSON.stringify(creds), keys.key, keys.keyId);
  const row = await client.emailProviderConfig.create({
    data: {
      adapter: body.adapter,
      label: body.label.trim().slice(0, 80) || body.adapter,
      isActive: body.isActive ?? false,
      priority: body.priority ?? 0,
      useAsFallback: body.useAsFallback ?? true,
      fromEmail,
      fromName: body.fromName?.trim() || null,
      replyTo: body.replyTo?.trim() || null,
      settingsJson: (body.settingsJson ?? {}) as object,
      credentialsEnc: encrypted.ciphertext,
      credentialsKeyId: encrypted.keyId,
      verifiedAt: body.markVerified ? new Date() : null,
    },
  });
  await writeAudit({
    actorUserId,
    action: 'email.provider.create',
    targetType: 'email_provider',
    targetId: row.id,
    meta: { adapter: row.adapter, label: row.label },
  });
  return { ok: true as const, data: { id: row.id } };
}

export async function updateEmailProvider(actorUserId: string, id: string, body: ProviderInput) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  const existing = await client.emailProviderConfig.findUnique({ where: { id } });
  if (!existing) return { ok: false as const, status: 404, error: 'درگاه پیدا نشد' };
  const keys = encryption();
  let credentialsEnc = existing.credentialsEnc;
  let credentialsKeyId = existing.credentialsKeyId;
  if (body.credentials && keys) {
    const encrypted = encryptSecret(JSON.stringify(body.credentials), keys.key, keys.keyId);
    credentialsEnc = encrypted.ciphertext;
    credentialsKeyId = encrypted.keyId;
  }
  const row = await client.emailProviderConfig.update({
    where: { id },
    data: {
      adapter: body.adapter ?? existing.adapter,
      label: body.label?.trim().slice(0, 80) || existing.label,
      isActive: body.isActive ?? existing.isActive,
      priority: body.priority ?? existing.priority,
      useAsFallback: body.useAsFallback ?? existing.useAsFallback,
      fromEmail: body.fromEmail?.trim() || existing.fromEmail,
      fromName: body.fromName === undefined ? existing.fromName : body.fromName?.trim() || null,
      replyTo: body.replyTo === undefined ? existing.replyTo : body.replyTo?.trim() || null,
      settingsJson: (body.settingsJson ?? existing.settingsJson) as object,
      credentialsEnc,
      credentialsKeyId,
      verifiedAt: body.markVerified ? new Date() : existing.verifiedAt,
    },
  });
  await writeAudit({
    actorUserId,
    action: 'email.provider.update',
    targetType: 'email_provider',
    targetId: row.id,
    meta: { adapter: row.adapter, label: row.label, isActive: row.isActive },
  });
  return { ok: true as const, data: { id: row.id } };
}

export async function deleteEmailProvider(actorUserId: string, id: string) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'حذف ممکن نشد' };
  const existing = await client.emailProviderConfig.findUnique({ where: { id } });
  if (!existing) return { ok: false as const, status: 404, error: 'درگاه پیدا نشد' };
  await client.emailProviderConfig.delete({ where: { id } });
  await writeAudit({
    actorUserId,
    action: 'email.provider.delete',
    targetType: 'email_provider',
    targetId: id,
    meta: { adapter: existing.adapter },
  });
  return { ok: true as const };
}

export async function runEmailProviderTest(actorUserId: string, id: string, toEmail: string) {
  void id;
  const result = await sendTestEmail(toEmail, actorUserId);
  if (!result.ok) return result;
  return result;
}

export async function listEmailMessageLogs(page: number) {
  const client = db();
  if (!client) return null;
  const take = 40;
  const skip = Math.max(0, (page - 1) * take);
  const [rows, total] = await Promise.all([
    client.emailMessage.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      select: {
        id: true,
        eventKey: true,
        toEmail: true,
        subject: true,
        status: true,
        kind: true,
        createdAt: true,
        sentAt: true,
        errorMessage: true,
      },
    }),
    client.emailMessage.count(),
  ]);
  return {
    total,
    page,
    pageSize: take,
    rows: rows.map((row) => ({
      ...row,
      toEmail: maskEmail(row.toEmail),
      createdAt: row.createdAt.toISOString(),
      sentAt: row.sentAt?.toISOString() ?? null,
    })),
  };
}