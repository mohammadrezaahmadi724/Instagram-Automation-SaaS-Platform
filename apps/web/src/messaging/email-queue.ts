import {
  bullmqEntityJobId,
  emailOutboundJobAttempts,
  emailOutboundJobBackoff,
  isBullmqDuplicateJobError,
  productQueueNames,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import Redis from 'ioredis';

let queue: import('bullmq').Queue | null = null;

export async function emailOutboundQueue() {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  if (!queue) {
    const { Queue } = await import('bullmq');
    queue = new Queue(productQueueNames.emailOutbound, {
      connection: new Redis(url, { maxRetriesPerRequest: null }),
    });
  }
  return queue;
}

type QueueLike = {
  add: (
    name: string,
    data: { emailMessageId: string },
    opts: {
      jobId: string;
      removeOnComplete: number;
      removeOnFail: number;
      attempts: number;
      backoff: { type: 'exponential'; delay: number };
    },
  ) => Promise<unknown>;
  getJob: (jobId: string) => Promise<{ getState: () => Promise<string>; remove: () => Promise<void> } | undefined>;
};

export async function addEmailOutboundJob(jobs: QueueLike, emailMessageId: string) {
  const jobId = bullmqEntityJobId(emailMessageId);
  const opts = {
    jobId,
    removeOnComplete: 1000,
    removeOnFail: 5000,
    attempts: emailOutboundJobAttempts,
    backoff: emailOutboundJobBackoff,
  };
  const existing = await jobs.getJob(jobId);
  if (existing) {
    const state = await existing.getState();
    if (state === 'waiting' || state === 'delayed' || state === 'active' || state === 'prioritized') {
      return true;
    }
    if (state === 'completed' || state === 'failed') {
      await existing.remove().catch(() => undefined);
    }
  }
  try {
    await jobs.add('send', { emailMessageId }, opts);
  } catch (error) {
    if (isBullmqDuplicateJobError(error)) return true;
    throw error;
  }
  return true;
}

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

/** Idempotent: skips terminal delivery states; safe to call for stuck `QUEUED` rows. */
export async function enqueueEmailOutbound(emailMessageId: string) {
  const jobs = await emailOutboundQueue();
  if (!jobs) return false;
  const client = db();
  if (client) {
    const message = await client.emailMessage.findUnique({
      where: { id: emailMessageId },
      select: { status: true },
    });
    if (!message) return false;
    if (
      message.status === 'SENT' ||
      message.status === 'DELIVERED' ||
      message.status === 'SUPPRESSED' ||
      message.status === 'BOUNCED' ||
      message.status === 'COMPLAINED'
    ) {
      return true;
    }
    if (message.status !== 'QUEUED' && message.status !== 'SENDING' && message.status !== 'FAILED') {
      return false;
    }
  }
  await addEmailOutboundJob(jobs, emailMessageId);
  return true;
}

/** Re-enqueue rows stuck in `QUEUED` (e.g. after a failed `queue.add` with invalid job id). */
export async function recoverQueuedEmailOutbound(limit = 50) {
  const client = db();
  const jobs = await emailOutboundQueue();
  if (!client || !jobs) return { recovered: 0 };
  const rows = await client.emailMessage.findMany({
    where: { status: 'QUEUED' },
    orderBy: { createdAt: 'asc' },
    take: limit,
    select: { id: true },
  });
  let recovered = 0;
  for (const row of rows) {
    const ok = await enqueueEmailOutbound(row.id);
    if (ok) recovered += 1;
  }
  return { recovered };
}