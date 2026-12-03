import { addEmailOutboundJob, productQueueNames } from '@directora/core';
import { getPrisma } from '@directora/db';
import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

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
    let recovered = 0;
    for (const row of rows) {
      const added = await addEmailOutboundJob(queue, row.id);
      if (added) recovered += 1;
    }
    return { recovered };
  } finally {
    await queue.close();
  }
}