import { formatJalali } from '@directora/core';
import { getPrisma } from '@directora/db';
import type { Redis } from 'ioredis';
import { notifyEmailWorker } from './notify-email.js';
import { notifySmsWorker } from './notify-sms.js';

function appUrl() {
  return (process.env.APP_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
}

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
      const endsAtFa = formatJalali(endsAt);
      await notifySmsWorker(redis, {
        eventKey: 'subscription.expired',
        workspaceId: sub.workspaceId,
        vars: { plan: planName, date: endsAtFa },
        dedupeKey: `subscription.expired:${sub.id}`,
      });
      await notifyEmailWorker(redis, {
        eventKey: 'subscription.expired',
        workspaceId: sub.workspaceId,
        vars: {
          planName,
          endsAtFa,
          actionUrl: `${appUrl()}/app/billing`,
        },
        dedupeKey: `subscription.expired:email:${sub.id}`,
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
      await notifyEmailWorker(redis, {
        eventKey: 'subscription.expiring',
        workspaceId: sub.workspaceId,
        vars: {
          planName,
          daysLeft: String(daysLeft),
          actionUrl: `${appUrl()}/app/billing`,
        },
        dedupeKey: `subscription.expiring:email:${sub.id}:${daysLeft}`,
      });
    }
  }
}