import {
  bullmqEntityJobId,
  emailOutboundJobAttempts,
  emailOutboundJobBackoff,
  isBullmqDuplicateJobError,
} from './bullmq-jobs.js';

export type EmailOutboundQueueLike = {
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

export function emailOutboundJobOpts(emailMessageId: string) {
  return {
    jobId: bullmqEntityJobId(emailMessageId),
    removeOnComplete: 1000,
    removeOnFail: 5000,
    attempts: emailOutboundJobAttempts,
    backoff: emailOutboundJobBackoff,
  };
}

/** Returns true when `queue.add` ran (new job). False when an equivalent job is already pending. */
export async function addEmailOutboundJob(jobs: EmailOutboundQueueLike, emailMessageId: string): Promise<boolean> {
  const opts = emailOutboundJobOpts(emailMessageId);
  const existing = await jobs.getJob(opts.jobId);
  if (existing) {
    const state = await existing.getState();
    if (state === 'waiting' || state === 'delayed' || state === 'active' || state === 'prioritized') {
      return false;
    }
    if (state === 'completed' || state === 'failed') {
      await existing.remove().catch(() => undefined);
    }
  }
  try {
    await jobs.add('send', { emailMessageId }, opts);
    return true;
  } catch (error) {
    if (isBullmqDuplicateJobError(error)) return false;
    throw error;
  }
}