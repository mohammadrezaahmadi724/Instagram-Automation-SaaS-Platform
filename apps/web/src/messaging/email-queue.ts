import { addEmailOutboundJob, productQueueNames } from '@directora/core';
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

export { addEmailOutboundJob } from '@directora/core';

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
    const added = await addEmailOutboundJob(jobs, row.id);
    if (added) recovered += 1;
  }
  return { recovered };
}