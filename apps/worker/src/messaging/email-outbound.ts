import { decryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import {
  emailAdapterImplemented,
  processEmailSend,
  type EmailCredentials,
  type EmailProviderRow,
} from '@directora/messaging';
import type { Job } from 'bullmq';
import type { Redis } from 'ioredis';

type EmailJob = { emailMessageId: string };

function encryption() {
  const key = process.env.ENCRYPTION_KEY;
  const keyId = process.env.ENCRYPTION_KEY_ID;
  if (!key || !keyId) return null;
  return { key, keyId };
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

async function rememberTestLink(redis: Redis | undefined, to: string, html: string) {
  if (!redis || process.env.EMAIL_TEST_HELPER !== '1') return;
  const match = html.match(/href="([^"]+)"/i);
  const path = match?.[1];
  if (!path) return;
  await redis.set(`email:test:${to}`, path, 'EX', 120);
}

export async function processEmailOutboundJob(job: Job<EmailJob>, redis?: Redis) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL missing');
  const db = getPrisma(url);
  const message = await db.emailMessage.findUnique({ where: { id: job.data.emailMessageId } });
  if (!message) return;
  if (message.status === 'SENT' || message.status === 'DELIVERED' || message.status === 'SUPPRESSED') {
    return;
  }

  let providerRow: EmailProviderRow | null = null;
  let credentials: EmailCredentials = {};

  if (message.providerId) {
    const pinned = await db.emailProviderConfig.findUnique({ where: { id: message.providerId } });
    if (pinned?.isActive && emailAdapterImplemented(pinned.adapter)) {
      providerRow = toProviderRow(pinned);
      credentials = decryptCredentials(pinned);
    }
  }

  if (!providerRow) {
    const rows = await db.emailProviderConfig.findMany({
      where: { isActive: true },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
    for (const raw of rows) {
      if (!emailAdapterImplemented(raw.adapter)) continue;
      providerRow = toProviderRow(raw);
      credentials = decryptCredentials(raw);
      break;
    }
  }

  if (!providerRow) {
    if (process.env.NODE_ENV !== 'production' && process.env.EMAIL_PROVIDER !== 'smtp') {
      providerRow = {
        id: 'worker-console',
        adapter: 'console',
        label: 'Console',
        isActive: true,
        priority: 0,
        useAsFallback: true,
        fromEmail: process.env.EMAIL_FROM?.trim() || 'noreply@localhost',
        fromName: process.env.EMAIL_FROM_NAME?.trim() || 'Directora',
        replyTo: null,
        settingsJson: {},
      };
    } else {
      await db.emailMessage.update({
        where: { id: message.id },
        data: { status: 'FAILED', errorCode: 'no_provider', errorMessage: 'ارسال ایمیل تنظیم نشده است' },
      });
      return;
    }
  }

  await db.emailMessage.update({ where: { id: message.id }, data: { status: 'SENDING' } });

  const sent = await processEmailSend({
    provider: providerRow,
    credentials,
    payload: {
      toEmail: message.toEmail,
      subject: message.subject,
      html: message.bodyHtml,
      text: message.bodyText,
    },
    consoleHook: async (input) => {
      await rememberTestLink(redis, message.toEmail, input.html);
    },
  });

  const providerDbId =
    message.providerId ??
    (providerRow.id.startsWith('worker-') || providerRow.id.startsWith('env-') ? null : providerRow.id);

  if (sent.ok) {
    await db.emailMessage.update({
      where: { id: message.id },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        providerMessageId: sent.providerMessageId,
        providerId: providerRow.id.startsWith('worker-') ? message.providerId : providerRow.id,
      },
    });
    if (message.kind === 'TEST' && providerDbId) {
      await db.emailProviderConfig.update({
        where: { id: providerDbId },
        data: { lastTestAt: new Date(), lastTestOk: true },
      });
    }
    return;
  }

  await db.emailMessage.update({
    where: { id: message.id },
    data: {
      status: sent.retriable ? 'QUEUED' : 'FAILED',
      errorCode: sent.code,
      errorMessage: sent.message,
    },
  });
  if (message.kind === 'TEST' && providerDbId && !sent.retriable) {
    await db.emailProviderConfig.update({
      where: { id: providerDbId },
      data: { lastTestAt: new Date(), lastTestOk: false },
    });
  }
  if (sent.retriable) throw new Error(sent.message);
}