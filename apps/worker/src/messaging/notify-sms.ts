import {
  isBullmqDuplicateJobError,
  productQueueNames,
  smsCategoryExemptFromOptOut,
  smsEventByKey,
  smsOutboundJobOpts,
  type NotifySmsInput,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

async function enqueue(redis: Redis, smsMessageId: string, vars: Record<string, string>) {
  const queue = new Queue(productQueueNames.smsOutbound, {
    connection: redis,
  });
  try {
    const opts = smsOutboundJobOpts(smsMessageId);
    try {
      await queue.add('send', { smsMessageId, vars }, opts);
    } catch (error) {
      if (isBullmqDuplicateJobError(error)) return;
      throw error;
    }
  } finally {
    await queue.close();
  }
}

export async function notifySmsWorker(redis: Redis, input: NotifySmsInput) {
  const def = smsEventByKey(input.eventKey);
  if (!def) return;
  const client = db();
  if (!client) return;
  const kind = def.category === 'OTP' ? 'OTP' : 'SERVICE';
  const vars = input.vars ?? {};
  const phones: string[] = [];
  if (input.superAdmins || def.audience === 'SUPER_ADMIN') {
    const rows = await client.user.findMany({
      where: { isSuperAdmin: true, isActive: true, phoneE164: { not: null } },
      select: { phoneE164: true },
    });
    for (const row of rows) if (row.phoneE164) phones.push(row.phoneE164);
  } else if ((def.audience === 'WORKSPACE_OWNER' || def.audience === 'WORKSPACE_ADMINS') && input.workspaceId) {
    const roles = def.audience === 'WORKSPACE_OWNER' ? (['OWNER'] as const) : (['OWNER', 'ADMIN'] as const);
    const memberships = await client.membership.findMany({
      where: { workspaceId: input.workspaceId, role: { in: [...roles] } },
      include: { user: { select: { phoneE164: true, isActive: true } } },
    });
    const set = new Set<string>();
    for (const item of memberships) {
      if (item.user.isActive && item.user.phoneE164) set.add(item.user.phoneE164);
    }
    phones.push(...set);
  } else if (def.audience === 'USER' && input.userId) {
    const user = await client.user.findUnique({
      where: { id: input.userId },
      select: { phoneE164: true, isActive: true },
    });
    if (user?.isActive && user.phoneE164) phones.push(user.phoneE164);
  }
  const exempt = smsCategoryExemptFromOptOut(def.category);
  for (const phone of phones) {
    const dedupeKey =
      input.dedupeKey && phones.length > 1 ? `${input.dedupeKey}:${phone}` : input.dedupeKey;
    if (dedupeKey) {
      const existing = await client.smsMessage.findUnique({ where: { dedupeKey } });
      if (existing) continue;
    }
    if (!exempt) {
      const opt = await client.smsOptOut.findUnique({ where: { phoneE164: phone } });
      if (opt) continue;
    }
    const message = await client.smsMessage.create({
      data: {
        kind,
        eventKey: input.eventKey,
        toE164: phone,
        status: 'QUEUED',
        dedupeKey: dedupeKey ?? null,
      },
    });
    await enqueue(redis, message.id, vars);
  }
}