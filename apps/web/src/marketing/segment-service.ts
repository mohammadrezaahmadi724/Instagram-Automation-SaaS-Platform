import type { SegmentRules } from '@directora/core';
import { getPrisma } from '@directora/db';
import { maskEmail, maskPhoneE164 } from '@directora/messaging';
import { latestConsentStatus } from './consent-service';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

type UserRow = {
  id: string;
  email: string | null;
  phoneE164: string | null;
  emailVerifiedAt: Date | null;
  memberships: {
    workspace: {
      subscriptions: { status: string; endsAt: Date; plan: { code: string } }[];
    };
  }[];
};

async function trialState(user: UserRow) {
  const now = Date.now();
  let active: { status: string; endsAt: Date; plan: { code: string } } | null = null;
  for (const membership of user.memberships) {
    for (const sub of membership.workspace.subscriptions) {
      if (sub.endsAt.getTime() > now && (sub.status === 'TRIAL' || sub.status === 'ACTIVE')) {
        if (!active || sub.endsAt > active.endsAt) active = sub;
      }
    }
  }
  if (!active) return 'expired' as const;
  if (active.status === 'TRIAL') return 'in_trial' as const;
  return 'paid_active' as const;
}

async function passesFilter(user: UserRow, filter: SegmentRules['filters'][number]) {
  if (filter.type === 'emailVerified') {
    return filter.required ? Boolean(user.emailVerifiedAt) : true;
  }
  if (filter.type === 'planCode') {
    const codes = new Set<string>();
    for (const membership of user.memberships) {
      for (const sub of membership.workspace.subscriptions) {
        if (sub.endsAt.getTime() > Date.now()) codes.add(sub.plan.code);
      }
    }
    return filter.codes.some((code) => codes.has(code));
  }
  if (filter.type === 'trialState') {
    return (await trialState(user)) === filter.state;
  }
  if (filter.type === 'marketingConsent') {
    return latestConsentStatus({
      userId: user.id,
      channel: filter.channel,
      purpose: filter.purpose ?? 'MARKETING',
    });
  }
  return false;
}

export async function resolveSegmentUsers(rules: SegmentRules) {
  const client = db();
  if (!client) return { users: [], skipped: { noConsent: 0, noDestination: 0 } };
  const users = await client.user.findMany({
    where: { isActive: true },
    select: {
      id: true,
      email: true,
      phoneE164: true,
      emailVerifiedAt: true,
      memberships: {
        select: {
          workspace: {
            select: {
              subscriptions: {
                where: { endsAt: { gt: new Date() } },
                select: { status: true, endsAt: true, plan: { select: { code: true } } },
              },
            },
          },
        },
      },
    },
  });
  const matched: UserRow[] = [];
  let noConsent = 0;
  let noDestination = 0;
  for (const user of users) {
    let ok = true;
    for (const filter of rules.filters) {
      if (!(await passesFilter(user, filter))) {
        ok = false;
        if (filter.type === 'marketingConsent') noConsent += 1;
        break;
      }
    }
    if (!ok) continue;
    matched.push(user);
  }
  for (const user of matched) {
    if (!user.email && !user.phoneE164) noDestination += 1;
  }
  return { users: matched, skipped: { noConsent, noDestination } };
}

export async function previewSegment(rules: SegmentRules, channel: 'EMAIL' | 'SMS') {
  const { users, skipped } = await resolveSegmentUsers(rules);
  const samples = users.slice(0, 10).map((user) => ({
    id: user.id,
    email: user.email ? maskEmail(user.email) : null,
    phone: user.phoneE164 ? maskPhoneE164(user.phoneE164) : null,
    destination: channel === 'EMAIL' ? (user.email ? maskEmail(user.email) : null) : user.phoneE164 ? maskPhoneE164(user.phoneE164) : null,
  }));
  const eligible = users.filter((user) =>
    channel === 'EMAIL' ? Boolean(user.email && user.emailVerifiedAt) : Boolean(user.phoneE164),
  );
  return {
    total: users.length,
    eligible: eligible.length,
    skipped,
    samples,
  };
}