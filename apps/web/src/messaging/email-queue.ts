import { productQueueNames } from '@directora/core';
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

export async function enqueueEmailOutbound(emailMessageId: string) {
  const jobs = await emailOutboundQueue();
  if (!jobs) return false;
  await jobs.add(
    'send',
    { emailMessageId },
    {
      jobId: `email:${emailMessageId}`,
      removeOnComplete: 1000,
      removeOnFail: 5000,
      attempts: 5,
      backoff: { type: 'exponential', delay: 3000 },
    },
  );
  return true;
}