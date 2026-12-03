import { formatJalali } from '@directora/core';
import { getPrisma } from '@directora/db';
import type { Redis } from 'ioredis';
import { notifySmsWorker } from './notify-sms.js';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export async function processSmsSubscriptionScan(redis: Redis) {
  const client = db();
  if (!client) return;
  const now = new Date();
  const subs = await client.subscription.findMany({
    where: { status: { in: ['TRIAL', 'ACTIVE'] } },
    include: { plan: true },
  });
  for (const sub of subs) {
    const planName = sub.status === 'TRIAL' ? 'آزمایشی' : sub.plan.nameFa;
    const endsAt = sub.endsAt;
    if (endsAt.getTime() <= now.getTime()) {
      await notifySmsWorker(redis, {
        eventKey: 'subscription.expired',
        workspaceId: sub.workspaceId,
        vars: { plan: planName, date: formatJalali(endsAt) },
        dedupeKey: `subscription.expired:${sub.id}`,
      });
      continue;
    }
    const daysLeft = Math.ceil((endsAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
    if (daysLeft === 3 || daysLeft === 1) {
      await notifySmsWorker(redis, {
        eventKey: 'subscription.expiring',
        workspaceId: sub.workspaceId,
        vars: { plan: planName, days: String(daysLeft) },
        dedupeKey: `subscription.expiring:${sub.id}:${daysLeft}`,
      });
    }
  }
}