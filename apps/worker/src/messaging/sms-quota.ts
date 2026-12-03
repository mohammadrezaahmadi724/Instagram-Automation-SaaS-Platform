import { toPersianDigits, utcMonthPeriodKey } from '@directora/core';
import type { Redis } from 'ioredis';
import { notifyEmailWorker } from './notify-email.js';
import { notifySmsWorker } from './notify-sms.js';

function appUrl() {
  return (process.env.APP_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
}

export async function notifyQuotaFromWorker(
  redis: Redis,
  input: {
    workspaceId: string;
    planName: string;
    used: number;
    max: number;
    kind: 'warning' | 'reached';
  },
) {
  const period = utcMonthPeriodKey();
  if (input.kind === 'reached') {
    await notifySmsWorker(redis, {
      eventKey: 'usage.quota_reached',
      workspaceId: input.workspaceId,
      vars: { plan: input.planName },
      dedupeKey: `usage.quota_reached:${input.workspaceId}:${period}`,
    });
    await notifyEmailWorker(redis, {
      eventKey: 'usage.quota_reached',
      workspaceId: input.workspaceId,
      vars: {
        planName: input.planName,
        used: toPersianDigits(String(input.used)),
        max: toPersianDigits(String(input.max)),
        actionUrl: `${appUrl()}/app/billing`,
      },
      dedupeKey: `usage.quota_reached:email:${input.workspaceId}:${period}`,
    });
    return;
  }
  if (input.used / input.max >= 0.8) {
    await notifySmsWorker(redis, {
      eventKey: 'usage.quota_warning',
      workspaceId: input.workspaceId,
      vars: { percent: '80', plan: input.planName },
      dedupeKey: `usage.quota_warning:${input.workspaceId}:${period}:80`,
    });
    await notifyEmailWorker(redis, {
      eventKey: 'usage.quota_warning',
      workspaceId: input.workspaceId,
      vars: {
        percent: '80',
        planName: input.planName,
        used: toPersianDigits(String(input.used)),
        max: toPersianDigits(String(input.max)),
        actionUrl: `${appUrl()}/app/billing`,
      },
      dedupeKey: `usage.quota_warning:email:${input.workspaceId}:${period}:80`,
    });
  }
}