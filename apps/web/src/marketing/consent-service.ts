import { CONSENT_TEXT_VERSION } from '@directora/core';
import { getPrisma } from '@directora/db';
import { createHash } from 'node:crypto';
import { normalizeEmail } from '../auth/email-normalize';

type Channel = 'EMAIL' | 'SMS';
type Purpose = 'ONBOARDING' | 'MARKETING';
type Source = 'SIGNUP' | 'PREFERENCE_CENTER' | 'UNSUBSCRIBE_LINK' | 'SMS_OPTOUT' | 'ADMIN_IMPORT' | 'ONBOARDING_STEP';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function hashIp(ip: string) {
  return createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

export async function latestConsentStatus(input: {
  userId?: string;
  email?: string;
  phoneE164?: string;
  channel: Channel;
  purpose: Purpose;
}) {
  const client = db();
  if (!client) return false;
  const where =
    input.userId != null
      ? { userId: input.userId, channel: input.channel, purpose: input.purpose }
      : input.email
        ? { email: normalizeEmail(input.email), channel: input.channel, purpose: input.purpose }
        : input.phoneE164
          ? { phoneE164: input.phoneE164, channel: input.channel, purpose: input.purpose }
          : null;
  if (!where) return false;
  const row = await client.consentRecord.findFirst({
    where,
    orderBy: { createdAt: 'desc' },
  });
  return row?.status === 'GRANTED';
}

export async function recordConsent(input: {
  userId?: string;
  email?: string;
  phoneE164?: string;
  channel: Channel;
  purpose: Purpose;
  granted: boolean;
  source: Source;
  ip?: string;
  userAgent?: string;
}) {
  const client = db();
  if (!client) return { ok: false as const, reason: 'no_db' as const };
  await client.consentRecord.create({
    data: {
      userId: input.userId ?? null,
      email: input.email ? normalizeEmail(input.email) : null,
      phoneE164: input.phoneE164 ?? null,
      channel: input.channel,
      purpose: input.purpose,
      status: input.granted ? 'GRANTED' : 'REVOKED',
      source: input.source,
      textVersion: CONSENT_TEXT_VERSION,
      ipHash: input.ip ? hashIp(input.ip) : null,
      userAgent: input.userAgent?.slice(0, 255) ?? null,
    },
  });
  if (!input.granted && input.email) {
    const normalized = normalizeEmail(input.email);
    if (normalized) {
      await client.emailSuppression.upsert({
        where: { email: normalized },
        create: { email: normalized, reason: 'UNSUBSCRIBE', source: input.source },
        update: {},
      });
    }
  }
  if (!input.granted && input.phoneE164) {
    await client.smsOptOut.upsert({
      where: { phoneE164: input.phoneE164 },
      create: { phoneE164: input.phoneE164, source: input.source },
      update: {},
    });
  }
  return { ok: true as const };
}

export async function consentStats() {
  const client = db();
  if (!client) return null;
  const users = await client.user.findMany({ where: { isActive: true }, select: { id: true, email: true, phoneE164: true } });
  const result: Record<string, number> = {};
  for (const channel of ['EMAIL', 'SMS'] as const) {
    for (const purpose of ['ONBOARDING', 'MARKETING'] as const) {
      let count = 0;
      for (const user of users) {
        if (await latestConsentStatus({ userId: user.id, channel, purpose })) count += 1;
      }
      result[`${channel}:${purpose}`] = count;
    }
  }
  const optOuts = await client.smsOptOut.count();
  const suppressed = await client.emailSuppression.count();
  return { granted: result, smsOptOuts: optOuts, emailSuppressions: suppressed };
}