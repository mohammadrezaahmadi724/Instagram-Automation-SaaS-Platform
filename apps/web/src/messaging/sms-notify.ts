import {
  smsCategoryExemptFromOptOut,
  smsEventByKey,
  type NotifySmsInput,
  type SmsEventAudience,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { normalizeIranMobile } from '../auth/phone';
import { enqueueSmsOutbound } from './sms-queue';
import { dispatchQueuedSms } from './sms-runtime';

export type { NotifySmsInput };

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

async function smsEnabled(eventKey: string, defaultsOn: boolean, locked: boolean) {
  if (locked) return true;
  const client = db();
  if (!client) return defaultsOn;
  const row = await client.notificationEventSetting.findUnique({ where: { eventKey } });
  if (!row) return defaultsOn;
  return row.smsEnabled;
}

async function servicePaused() {
  const client = db();
  if (!client) return false;
  const row = await client.systemSetting.findUnique({ where: { key: 'sms.service_paused' } });
  const value = row?.valueJson;
  return Boolean(value && typeof value === 'object' && (value as { paused?: boolean }).paused);
}

async function resolvePhones(audience: SmsEventAudience, input: NotifySmsInput): Promise<string[]> {
  const client = db();
  if (!client) return [];
  if (audience === 'PREVIOUS_PHONE') {
    const phone = input.phoneE164 ? normalizeIranMobile(input.phoneE164) : null;
    return phone ? [phone] : [];
  }
  if (input.superAdmins || audience === 'SUPER_ADMIN') {
    const rows = await client.user.findMany({
      where: { isSuperAdmin: true, isActive: true, phoneE164: { not: null } },
      select: { phoneE164: true },
    });
    return rows.map((r) => r.phoneE164).filter((p): p is string => Boolean(p));
  }
  if (audience === 'USER' && input.userId) {
    const user = await client.user.findUnique({
      where: { id: input.userId },
      select: { phoneE164: true, isActive: true },
    });
    if (!user?.isActive || !user.phoneE164) return [];
    return [user.phoneE164];
  }
  if ((audience === 'WORKSPACE_OWNER' || audience === 'WORKSPACE_ADMINS') && input.workspaceId) {
    const roles =
      audience === 'WORKSPACE_OWNER' ? (['OWNER'] as const) : (['OWNER', 'ADMIN'] as const);
    const memberships = await client.membership.findMany({
      where: { workspaceId: input.workspaceId, role: { in: [...roles] } },
      include: { user: { select: { phoneE164: true, isActive: true } } },
    });
    const phones = new Set<string>();
    for (const item of memberships) {
      if (item.user.isActive && item.user.phoneE164) phones.add(item.user.phoneE164);
    }
    return [...phones];
  }
  return [];
}

async function recordSkipped(input: {
  eventKey: string;
  toE164: string;
  errorCode: string;
  dedupeKey?: string;
  kind: 'OTP' | 'SERVICE';
}) {
  const client = db();
  if (!client) return;
  if (input.dedupeKey) {
    const existing = await client.smsMessage.findUnique({ where: { dedupeKey: input.dedupeKey } });
    if (existing) return;
  }
  await client.smsMessage.create({
    data: {
      kind: input.kind,
      eventKey: input.eventKey,
      toE164: input.toE164,
      status: 'SKIPPED',
      errorCode: input.errorCode,
      dedupeKey: input.dedupeKey ?? null,
    },
  });
}

export async function notifySms(input: NotifySmsInput) {
  try {
    const def = smsEventByKey(input.eventKey);
    if (!def) return { ok: false as const, reason: 'unknown_event' as const };
    const kind = def.category === 'OTP' ? 'OTP' : 'SERVICE';
    const vars = input.vars ?? {};
    if (def.category !== 'OTP' && (await servicePaused())) {
      const phones = await resolvePhones(def.audience, input);
      for (const phone of phones) {
        await recordSkipped({
          eventKey: input.eventKey,
          toE164: phone,
          errorCode: 'service_paused',
          ...(input.dedupeKey ? { dedupeKey: `${input.dedupeKey}:${phone}` } : {}),
          kind,
        });
      }
      return { ok: true as const, skipped: 'service_paused' as const };
    }
    const enabled = await smsEnabled(input.eventKey, def.defaultEnabled, Boolean(def.smsAlwaysOn));
    if (!enabled) return { ok: true as const, skipped: 'event_disabled' as const };

    const phones = await resolvePhones(def.audience, input);
    if (phones.length === 0) {
      return { ok: true as const, skipped: 'no_phone' as const };
    }

    const client = db();
    if (!client) return { ok: false as const, reason: 'no_db' as const };

    const exemptOptOut = smsCategoryExemptFromOptOut(def.category);
    const ids: string[] = [];

    for (const phone of phones) {
      const dedupeKey =
        input.dedupeKey && phones.length > 1
          ? `${input.dedupeKey}:${phone}`
          : input.dedupeKey;

      if (dedupeKey) {
        const existing = await client.smsMessage.findUnique({ where: { dedupeKey } });
        if (existing) continue;
      }

      if (!exemptOptOut) {
        const optOut = await client.smsOptOut.findUnique({ where: { phoneE164: phone } });
        if (optOut) {
          await recordSkipped({
            eventKey: input.eventKey,
            toE164: phone,
            errorCode: 'opted_out',
            ...(dedupeKey ? { dedupeKey } : {}),
            kind,
          });
          continue;
        }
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
      ids.push(message.id);
      const queued = await enqueueSmsOutbound(message.id, vars);
      if (!queued) {
        await dispatchQueuedSms(message.id, vars);
      }
    }

    return { ok: true as const, ids };
  } catch {
    return { ok: false as const, reason: 'internal' as const };
  }
}