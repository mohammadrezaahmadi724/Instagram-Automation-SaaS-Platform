import {
  bullmqEntityJobId,
  emailOutboundJobAttempts,
  emailOutboundJobBackoff,
  isBullmqDuplicateJobError,
  productQueueNames,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

async function enqueueQueuedRow(queue: Queue, emailMessageId: string) {
  const jobId = bullmqEntityJobId(emailMessageId);
  const existing = await queue.getJob(jobId);
  if (existing) {
    const state = await existing.getState();
    if (state === 'waiting' || state === 'delayed' || state === 'active' || state === 'prioritized') {
      return;
    }
    if (state === 'completed' || state === 'failed') {
      await existing.remove().catch(() => undefined);
    }
  }
  try {
    await queue.add(
      'send',
      { emailMessageId },
      {
        jobId,
        removeOnComplete: 1000,
        removeOnFail: 5000,
        attempts: emailOutboundJobAttempts,
        backoff: emailOutboundJobBackoff,
      },
    );
  } catch (error) {
    if (isBullmqDuplicateJobError(error)) return;
    throw error;
  }
}

export async function recoverStuckQueuedEmailMessages(connection: Redis, limit = 50) {
  const url = process.env.DATABASE_URL;
  if (!url) return { recovered: 0 };
  const db = getPrisma(url);
  const queue = new Queue(productQueueNames.emailOutbound, { connection: connection.duplicate() });
  try {
    const rows = await db.emailMessage.findMany({
      where: { status: 'QUEUED' },
      orderBy: { createdAt: 'asc' },
      take: limit,
      select: { id: true },
    });
    for (const row of rows) {
      await enqueueQueuedRow(queue, row.id);
    }
    return { recovered: rows.length };
  } finally {
    await queue.close();
  }
}