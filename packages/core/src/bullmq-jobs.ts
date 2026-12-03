/** BullMQ custom job ids must not contain ":" (see bullmq Queue.add validation). */
export function bullmqEntityJobId(entityId: string): string {
  if (entityId.includes(':')) {
    throw new Error('BullMQ jobId must not contain ":"');
  }
  return entityId;
}

/** Stable id for delayed DM follow-up jobs (no colons). */
export function dmFollowUpBullmqJobId(ruleId: string, igsid: string, webhookEventId: string): string {
  const raw = `followup-${ruleId}-${igsid}-${webhookEventId}`;
  return bullmqEntityJobId(raw);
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

export function smsOutboundJobOpts(smsMessageId: string) {
  return {
    jobId: bullmqEntityJobId(smsMessageId),
    removeOnComplete: 1000,
    removeOnFail: 5000,
    attempts: smsOutboundJobAttempts,
    backoff: smsOutboundJobBackoff,
  };
}