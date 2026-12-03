import { decryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import {
  emailAdapterImplemented,
  maskEmail,
  processEmailSend,
  type EmailCredentials,
  type EmailProviderRow,
} from '@directora/messaging';
import { appEnv, nonProductionRuntime } from '../auth/runtime-env';
import { rememberEmailTestLink } from '../auth/email-console';
import { resolvePublicAppUrl } from '../config/app-url';
import { enqueueEmailOutbound } from './email-queue';

export class EmailNotConfiguredError extends Error {
  constructor() {
    super('ارسال ایمیل تنظیم نشده است');
    this.name = 'EmailNotConfiguredError';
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

function decryptCredentials(row: { credentialsEnc: string; credentialsKeyId: string }): EmailCredentials {
  const keys = encryption();
  if (!keys) return {};
  try {
    const plain = decryptSecret(
      { keyId: row.credentialsKeyId, ciphertext: row.credentialsEnc },
      keys.key,
    );
    const parsed = JSON.parse(plain) as EmailCredentials;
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
  fromEmail: string;
  fromName: string | null;
  replyTo: string | null;
  settingsJson: unknown;
}): EmailProviderRow {
  return {
    id: row.id,
    adapter: row.adapter as EmailProviderRow['adapter'],
    label: row.label,
    isActive: row.isActive,
    priority: row.priority,
    useAsFallback: row.useAsFallback,
    fromEmail: row.fromEmail,
    fromName: row.fromName,
    replyTo: row.replyTo,
    settingsJson:
      row.settingsJson && typeof row.settingsJson === 'object'
        ? (row.settingsJson as Record<string, unknown>)
        : {},
  };
}

function extractFirstHref(html: string) {
  const match = html.match(/href="([^"]+)"/i);
  return match?.[1] ?? null;
}

function envSmtpEmailProvider(): { row: EmailProviderRow; credentials: EmailCredentials } | null {
  if (process.env.EMAIL_PROVIDER?.trim() !== 'smtp') return null;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) return null;
  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT?.trim() || '587');
  const secure = process.env.SMTP_SECURE === '1' || port === 465;
  const fromEmail = process.env.EMAIL_FROM?.trim() || user;
  return {
    row: {
      id: 'env-smtp',
      adapter: 'smtp',
      label: 'env:smtp',
      isActive: true,
      priority: 0,
      useAsFallback: false,
      fromEmail,
      fromName: process.env.EMAIL_FROM_NAME?.trim() || 'Directora',
      replyTo: process.env.EMAIL_REPLY_TO?.trim() || null,
      settingsJson: { host, port, secure },
    },
    credentials: { user, pass },
  };
}

async function consoleEmailProvider(): Promise<EmailProviderRow | null> {
  if (isProduction()) return null;
  const explicit = process.env.EMAIL_PROVIDER?.trim();
  if (explicit && explicit !== 'console') return null;
  return {
    id: 'env-console',
    adapter: 'console',
    label: 'Console',
    isActive: true,
    priority: -1,
    useAsFallback: true,
    fromEmail: process.env.EMAIL_FROM?.trim() || 'noreply@localhost',
    fromName: process.env.EMAIL_FROM_NAME?.trim() || 'Directora',
    replyTo: null,
    settingsJson: {},
  };
}

export async function hasActiveEmailProvider() {
  const client = db();
  if (!client) return false;
  const count = await client.emailProviderConfig.count({ where: { isActive: true } });
  if (count > 0) return true;
  return Boolean(await consoleEmailProvider());
}

export async function resolveEmailProviderById(
  id: string,
): Promise<{ row: EmailProviderRow; credentials: EmailCredentials } | null> {
  const client = db();
  if (!client) return null;
  const raw = await client.emailProviderConfig.findUnique({ where: { id } });
  if (!raw || !emailAdapterImplemented(raw.adapter)) return null;
  return { row: toProviderRow(raw), credentials: decryptCredentials(raw) };
}

export async function resolveEmailProvider(): Promise<{ row: EmailProviderRow; credentials: EmailCredentials }> {
  const client = db();
  if (client) {
    const rows = await client.emailProviderConfig.findMany({
      where: { isActive: true },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
    for (const raw of rows) {
      if (!emailAdapterImplemented(raw.adapter)) continue;
      return { row: toProviderRow(raw), credentials: decryptCredentials(raw) };
    }
  }
  const envSmtp = envSmtpEmailProvider();
  if (envSmtp) return envSmtp;
  const envConsole = await consoleEmailProvider();
  if (envConsole) {
    return { row: envConsole, credentials: {} };
  }
  throw new EmailNotConfiguredError();
}

async function touchEmailProviderTestResult(providerDbId: string, ok: boolean) {
  const client = db();
  if (!client) return;
  await client.emailProviderConfig.update({
    where: { id: providerDbId },
    data: { lastTestAt: new Date(), lastTestOk: ok },
  });
}

export async function sendTestEmail(toEmail: string, actorUserId: string, providerId?: string) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ارسال ممکن نشد' };
  const normalized = toEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { ok: false as const, status: 400, error: 'ایمیل معتبر نیست' };
  }
  let provider;
  if (providerId) {
    const resolved = await resolveEmailProviderById(providerId);
    if (!resolved) return { ok: false as const, status: 404, error: 'درگاه پیدا نشد' };
    provider = resolved;
  } else {
    try {
      provider = await resolveEmailProvider();
    } catch {
      return { ok: false as const, status: 503, error: 'ارسال ایمیل تنظیم نشده است' };
    }
  }
  const providerDbId = provider.row.id.startsWith('env-') ? null : provider.row.id;
  const appUrl = resolvePublicAppUrl();
  const subject = 'تست درگاه ایمیل — دایرکتورا';
  const html = `<p>این یک پیام تست است.</p><p><a href="${appUrl}">بازگشت به ${appUrl}</a></p>`;
  const text = `این یک پیام تست است.\n${appUrl}`;
  const message = await client.emailMessage.create({
    data: {
      providerId: providerDbId,
      kind: 'TEST',
      eventKey: null,
      toEmail: normalized,
      subject,
      bodyHtml: html,
      bodyText: text,
      status: 'QUEUED',
    },
  });
  const queued = await enqueueEmailOutbound(message.id);
  if (!queued && nonProductionRuntime()) {
    const sent = await processEmailSend({
      provider: provider.row,
      credentials: provider.credentials,
      payload: { toEmail: normalized, subject, html, text },
      consoleHook: async (input) => {
        const href = extractFirstHref(input.html);
        if (href) await rememberEmailTestLink(normalized, href);
      },
    });
    await client.emailMessage.update({
      where: { id: message.id },
      data: sent.ok
        ? { status: 'SENT', sentAt: new Date(), providerMessageId: sent.providerMessageId }
        : { status: 'FAILED', errorCode: sent.code, errorMessage: sent.message },
    });
    if (!sent.ok) {
      if (providerDbId) await touchEmailProviderTestResult(providerDbId, false);
      return { ok: false as const, status: 502, error: sent.message };
    }
    if (providerDbId) await touchEmailProviderTestResult(providerDbId, true);
  } else if (!queued) {
    return { ok: false as const, status: 503, error: 'صف ایمیل در دسترس نیست' };
  }
  void actorUserId;
  return { ok: true as const, data: { id: message.id, to: maskEmail(normalized), queued: Boolean(queued) } };
}

export async function dispatchQueuedEmail(emailMessageId: string) {
  const client = db();
  if (!client) return { ok: false as const, reason: 'no_db' as const };
  const message = await client.emailMessage.findUnique({ where: { id: emailMessageId } });
  if (!message) return { ok: false as const, reason: 'missing' as const };
  if (message.status === 'SENT' || message.status === 'DELIVERED') {
    return { ok: true as const, skipped: true as const };
  }
  const provider = await resolveEmailProvider();
  if (message.providerId && message.providerId !== provider.row.id && !provider.row.id.startsWith('env-')) {
    const row = await client.emailProviderConfig.findUnique({ where: { id: message.providerId } });
    if (row?.isActive) {
      provider.row = toProviderRow(row);
      provider.credentials = decryptCredentials(row);
    }
  }
  await client.emailMessage.update({
    where: { id: message.id },
    data: { status: 'SENDING' },
  });
  const sent = await processEmailSend({
    provider: provider.row,
    credentials: provider.credentials,
    payload: {
      toEmail: message.toEmail,
      subject: message.subject,
      html: message.bodyHtml,
      text: message.bodyText,
    },
    consoleHook: async (input) => {
      const href = extractFirstHref(input.html);
      if (href) await rememberEmailTestLink(message.toEmail, href);
    },
  });
  if (sent.ok) {
    await client.emailMessage.update({
      where: { id: message.id },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        providerMessageId: sent.providerMessageId,
        providerId: provider.row.id.startsWith('env-') ? message.providerId : provider.row.id,
      },
    });
    return { ok: true as const };
  }
  await client.emailMessage.update({
    where: { id: message.id },
    data: { status: sent.retriable ? 'QUEUED' : 'FAILED', errorCode: sent.code, errorMessage: sent.message },
  });
  return { ok: false as const, retriable: sent.retriable, error: sent.message };
}