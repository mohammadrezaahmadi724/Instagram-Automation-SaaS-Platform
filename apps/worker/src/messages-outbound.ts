import { decryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import {
  InstagramApiError,
  createInstagramApi,
  messageBody,
  resolveInstagramMode,
} from '@directora/instagram';
import type { Job } from 'bullmq';
import type { Redis } from 'ioredis';

const dayMs = 24 * 60 * 60 * 1000;

export type DmFollowUpJob = {
  workspaceId: string;
  instagramAccountId: string;
  ruleId: string;
  igsid: string;
  text: string;
  eventTimestamp: string;
  webhookEventId: string;
};

export async function processDmFollowUpJob(job: Job, redis: Redis) {
  const data = job.data as Partial<DmFollowUpJob>;
  if (
    !data.workspaceId ||
    !data.instagramAccountId ||
    !data.ruleId ||
    !data.igsid ||
    !data.text ||
    !data.eventTimestamp
  ) {
    return { ignored: true };
  }
  const age = Date.now() - new Date(data.eventTimestamp).getTime();
  if (age >= dayMs) return { skipped: 'WINDOW_CLOSED' };

  const lock = await redis.set(
    `followup:sent:${data.ruleId}:${data.igsid}:${data.webhookEventId ?? job.id}`,
    '1',
    'EX',
    String(8 * 24 * 60 * 60),
    'NX',
  );
  if (lock !== 'OK') return { skipped: 'DUPLICATE' };

  const databaseUrl = process.env.DATABASE_URL;
  const key = process.env.ENCRYPTION_KEY;
  if (!databaseUrl || !key) throw new InstagramApiError('TRANSIENT', true);
  const db = getPrisma(databaseUrl);
  const account = await db.instagramAccount.findFirst({
    where: { id: data.instagramAccountId, workspaceId: data.workspaceId, status: 'ACTIVE' },
  });
  if (!account?.accessTokenEnc || !account.tokenKeyId) return { skipped: 'NO_TOKEN' };
  const accessToken = decryptSecret(
    { keyId: account.tokenKeyId, ciphertext: account.accessTokenEnc },
    key,
  );
  const api = createInstagramApi({ mode: resolveInstagramMode(process.env) });
  try {
    await api.sendDirectMessage(
      accessToken,
      account.igUserId,
      data.igsid,
      '',
      undefined,
      { kind: 'text', message: messageBody(data.text, []) },
    );
    await db.automationLog.create({
      data: {
        workspaceId: data.workspaceId,
        instagramAccountId: account.id,
        ruleId: data.ruleId,
        webhookEventId: data.webhookEventId ?? null,
        igsid: data.igsid,
        triggerType: 'DM',
        actionType: 'FOLLOW_UP',
        status: 'SUCCESS',
      },
    });
    return { ok: true };
  } catch (error) {
    const apiError =
      error instanceof InstagramApiError ? error : new InstagramApiError('TRANSIENT', true);
    await db.automationLog.create({
      data: {
        workspaceId: data.workspaceId,
        instagramAccountId: account.id,
        ruleId: data.ruleId,
        webhookEventId: data.webhookEventId ?? null,
        igsid: data.igsid,
        triggerType: 'DM',
        actionType: 'FOLLOW_UP',
        status: apiError.code === 'RATE_LIMITED' ? 'RATE_LIMITED' : 'FAILED',
        errorCode: apiError.code,
      },
    });
    if (apiError.retryable && job.attemptsMade < (job.opts.attempts ?? 3)) throw apiError;
    return { failed: apiError.code };
  }
}