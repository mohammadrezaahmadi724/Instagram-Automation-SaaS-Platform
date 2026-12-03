import { decryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import {
  buildSmsAdapter,
  dispatchOtp,
  dispatchTemplate,
  sanitizeSmsErrorMessage,
  SmsTemplateMissingError,
  type DispatchTarget,
  type ProviderEventTemplate,
  type SmsCredentials,
  type SmsParamMapEntry,
  type SmsProviderRow,
  SmsSendError,
} from '@directora/messaging';
import type { Job } from 'bullmq';

type SmsJob = { smsMessageId: string; vars: Record<string, string> };

function encryption() {
  const key = process.env.ENCRYPTION_KEY;
  const keyId = process.env.ENCRYPTION_KEY_ID;
  if (!key || !keyId) return null;
  return { key, keyId };
}

function isProduction() {
  const appEnv = process.env.APP_ENV?.trim();
  if (appEnv === 'production') return true;
  if (appEnv === 'development' || appEnv === 'staging') return false;
  return process.env.NODE_ENV === 'production';
}

function nonProductionRuntime() {
  const appEnv = process.env.APP_ENV?.trim();
  return appEnv === 'development' || appEnv === 'staging';
}

function decryptCredentials(row: { credentialsEnc: string; credentialsKeyId: string }): SmsCredentials {
  const keys = encryption();
  if (!keys) return {};
  try {
    const plain = decryptSecret(
      { keyId: row.credentialsKeyId, ciphertext: row.credentialsEnc },
      keys.key,
    );
    return JSON.parse(plain) as SmsCredentials;
  } catch {
    return {};
  }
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

async function buildDispatchChain(db: ReturnType<typeof getPrisma>): Promise<DispatchTarget[]> {
  const rows = await db.smsProviderConfig.findMany({
    where: { isActive: true },
    orderBy: { priority: 'asc' },
  });
  const sorted = [...rows].sort((a, b) => a.priority - b.priority);
  const primary = sorted[0];
  if (!primary) return [];
  const pool = [primary, ...sorted.slice(1).filter((row) => row.useAsFallback)];
  const chain: DispatchTarget[] = [];
  for (const row of pool) {
    try {
      const mapped: SmsProviderRow = {
        id: row.id,
        adapter: row.adapter as SmsProviderRow['adapter'],
        label: row.label,
        isActive: row.isActive,
        priority: row.priority,
        useAsFallback: row.useAsFallback,
        serviceLine: row.serviceLine,
        otpTemplate: row.otpTemplate,
        settingsJson: (row.settingsJson ?? {}) as Record<string, unknown>,
      };
      const adapter = buildSmsAdapter(mapped, decryptCredentials(row), {
        isProduction: isProduction(),
        verifiedAt: row.verifiedAt,
      });
      chain.push({
        providerId: row.id,
        adapter,
        serviceLine: row.serviceLine,
        otpTemplate: row.otpTemplate,
        isPrimary: row.id === primary.id,
      });
    } catch {
      // skip
    }
  }
  return chain;
}

async function loadTemplates(
  db: ReturnType<typeof getPrisma>,
  eventKey: string,
): Promise<ProviderEventTemplate[]> {
  const rows = await db.smsTemplate.findMany({
    where: { eventKey, isEnabled: true, provider: { isActive: true } },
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

export async function processSmsOutboundJob(job: Job<SmsJob>) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL missing');
  const db = getPrisma(url);
  const message = await db.smsMessage.findUnique({ where: { id: job.data.smsMessageId } });
  if (!message || message.status !== 'QUEUED' || !message.eventKey) return;
  const chain = await buildDispatchChain(db);
  if (chain.length === 0) {
    await db.smsMessage.update({
      where: { id: message.id },
      data: { status: 'FAILED', errorCode: 'no_provider', errorMessage: 'ارسال پیامک تنظیم نشده است' },
    });
    return;
  }
  const vars = job.data.vars ?? {};
  const templates = await loadTemplates(db, message.eventKey);
  try {
    const send =
      message.eventKey === 'auth.otp'
        ? await dispatchOtp(chain, message.toE164, vars.code ?? '', {
            templates,
            isProduction: isProduction(),
            allowConsoleText: nonProductionRuntime(),
          })
        : await dispatchTemplate(chain, message.toE164, templates, vars);
    await db.smsMessage.update({
      where: { id: message.id },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        providerMessageId: send.result.providerMessageId ?? null,
        providerId: send.providerId,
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
    await db.smsMessage.update({
      where: { id: message.id },
      data: {
        status: code === 'no_template' && message.eventKey !== 'auth.otp' ? 'SKIPPED' : 'FAILED',
        errorCode: code,
        errorMessage: msg,
      },
    });
    if (error instanceof SmsSendError && error.retriable) throw error;
  }
}