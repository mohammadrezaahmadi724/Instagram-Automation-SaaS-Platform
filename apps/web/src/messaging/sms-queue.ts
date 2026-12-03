import { isBullmqDuplicateJobError, productQueueNames, smsOutboundJobOpts } from '@directora/core';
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
  try {
    await jobs.add('send', { smsMessageId, vars }, smsOutboundJobOpts(smsMessageId));
  } catch (error) {
    if (isBullmqDuplicateJobError(error)) return true;
    throw error;
  }
  return true;
}