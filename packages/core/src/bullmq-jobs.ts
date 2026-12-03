/** BullMQ custom job ids must not contain ":" (see bullmq Queue.add validation). */
export function bullmqEntityJobId(entityId: string): string {
  return entityId;
}

const JOB_EXISTS_RE = /already exists/i;

export function isBullmqDuplicateJobError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return JOB_EXISTS_RE.test(error.message);
}

export const emailOutboundJobAttempts = 5;
export const emailOutboundJobBackoff = { type: 'exponential' as const, delay: 3000 };

export const smsOutboundJobAttempts = 5;
export const smsOutboundJobBackoff = { type: 'exponential' as const, delay: 3000 };

export const campaignDispatchJobAttempts = 3;
export const campaignDispatchJobBackoff = { type: 'exponential' as const, delay: 5000 };