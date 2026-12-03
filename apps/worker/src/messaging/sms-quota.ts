import { utcMonthPeriodKey } from '@directora/core';
import type { Redis } from 'ioredis';
import { notifySmsWorker } from './notify-sms.js';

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
    return;
  }
  if (input.used / input.max >= 0.8) {
    await notifySmsWorker(redis, {
      eventKey: 'usage.quota_warning',
      workspaceId: input.workspaceId,
      vars: { percent: '80', plan: input.planName },
      dedupeKey: `usage.quota_warning:${input.workspaceId}:${period}:80`,
    });
  }
}