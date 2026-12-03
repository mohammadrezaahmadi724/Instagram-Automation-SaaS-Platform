import {
  bullmqEntityJobId,
  isBullmqDuplicateJobError,
  productQueueNames,
  smsOutboundJobAttempts,
  smsOutboundJobBackoff,
} from '@directora/core';
import Redis from 'ioredis';

let queue: import('bullmq').Queue | null = null;

export async function smsOutboundQueue() {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  if (!queue) {
    const { Queue } = await import('bullmq');
    queue = new Queue(productQueueNames.smsOutbound, {
      connection: new Redis(url, { maxRetriesPerRequest: null }),
    });
  }
  return queue;
}

export type SmsOutboundJob = {
  smsMessageId: string;
  vars: Record<string, string>;
};

export async function enqueueSmsOutbound(smsMessageId: string, vars: Record<string, string>) {
  const jobs = await smsOutboundQueue();
  if (!jobs) return false;
  const jobId = bullmqEntityJobId(smsMessageId);
  try {
    await jobs.add(
      'send',
      { smsMessageId, vars },
      {
        jobId,
        removeOnComplete: 1000,
        removeOnFail: 5000,
        attempts: smsOutboundJobAttempts,
        backoff: smsOutboundJobBackoff,
      },
    );
  } catch (error) {
    if (isBullmqDuplicateJobError(error)) return true;
    throw error;
  }
  return true;
}