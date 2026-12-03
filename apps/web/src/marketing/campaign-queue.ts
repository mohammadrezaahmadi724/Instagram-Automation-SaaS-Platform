import {
  bullmqEntityJobId,
  campaignDispatchJobAttempts,
  campaignDispatchJobBackoff,
  isBullmqDuplicateJobError,
  productQueueNames,
} from '@directora/core';
import Redis from 'ioredis';

let queue: import('bullmq').Queue | null = null;

export async function campaignDispatchQueue() {
  const url = process.env.REDIS_URL;
  if (!url) return null;
  if (!queue) {
    const { Queue } = await import('bullmq');
    queue = new Queue(productQueueNames.campaignDispatch, {
      connection: new Redis(url, { maxRetriesPerRequest: null }),
    });
  }
  return queue;
}

export async function enqueueCampaignDispatch(campaignId: string) {
  const jobs = await campaignDispatchQueue();
  if (!jobs) return false;
  const jobId = bullmqEntityJobId(campaignId);
  try {
    await jobs.add(
      'dispatch',
      { campaignId },
      {
        jobId,
        removeOnComplete: 500,
        removeOnFail: 2000,
        attempts: campaignDispatchJobAttempts,
        backoff: campaignDispatchJobBackoff,
      },
    );
  } catch (error) {
    if (isBullmqDuplicateJobError(error)) return true;
    throw error;
  }
  return true;
}