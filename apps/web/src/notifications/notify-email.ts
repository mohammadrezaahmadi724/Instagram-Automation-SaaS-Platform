import { notificationEventByKey, type SmsEventAudience } from '@directora/core';
import { smsEventByKey } from '@directora/core';
import { getPrisma } from '@directora/db';
import { normalizeEmail } from '../auth/email-normalize';
import { emitNotification } from './emit-notification';

export type NotifyEmailInput = {
  eventKey: string;
  userId?: string;
  workspaceId?: string;
  superAdmins?: boolean;
  /** مستقیم برای account.suspended و موارد خاص */
  toEmail?: string;
  vars?: Record<string, string>;
  dedupeKey?: string;
};

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

async function resolveEmails(
  audience: SmsEventAudience,
  input: NotifyEmailInput,
  skipActiveCheck = false,
): Promise<string[]> {
  const client = db();
  if (!client) return [];
  if (input.toEmail) {
    const email = normalizeEmail(input.toEmail);
    return email ? [email] : [];
  }
  if (input.superAdmins || audience === 'SUPER_ADMIN') {
    const rows = await client.user.findMany({
      where: { isSuperAdmin: true, isActive: true, email: { not: null } },
      select: { email: true },
    });
    return rows.map((r) => r.email).filter((e): e is string => Boolean(e));
  }
  if (audience === 'USER' && input.userId) {
    const user = await client.user.findUnique({
      where: { id: input.userId },
      select: { email: true, isActive: true },
    });
    if (!user?.email) return [];
    if (!skipActiveCheck && !user.isActive) return [];
    return [user.email];
  }
  if ((audience === 'WORKSPACE_OWNER' || audience === 'WORKSPACE_ADMINS') && input.workspaceId) {
    const roles =
      audience === 'WORKSPACE_OWNER' ? (['OWNER'] as const) : (['OWNER', 'ADMIN'] as const);
    const memberships = await client.membership.findMany({
      where: { workspaceId: input.workspaceId, role: { in: [...roles] } },
      include: { user: { select: { email: true, isActive: true } } },
    });
    const emails = new Set<string>();
    for (const item of memberships) {
      if (item.user.isActive && item.user.email) emails.add(item.user.email);
    }
    return [...emails];
  }
  return [];
}

export async function notifyEmail(input: NotifyEmailInput) {
  try {
    const def = notificationEventByKey(input.eventKey);
    if (!def) return { ok: false as const, reason: 'unknown_event' as const };
    const smsDef = smsEventByKey(input.eventKey);
    const audience = smsDef?.audience ?? 'USER';
    const skipActive = input.eventKey === 'account.suspended';
    const emails = await resolveEmails(audience, input, skipActive);
    if (emails.length === 0) return { ok: true as const, skipped: 'no_email' as const };
    const ids: string[] = [];
    for (const email of emails) {
      const dedupeKey =
        input.dedupeKey && emails.length > 1 ? `${input.dedupeKey}:${email}` : input.dedupeKey;
      const shouldPassUserId =
        input.userId &&
        (input.eventKey === 'billing.receipt_approved' ||
          input.eventKey === 'billing.receipt_rejected' ||
          input.eventKey === 'contact.form_submitted');
      const result = await emitNotification({
        eventKey: input.eventKey,
        toEmail: email,
        vars: input.vars ?? {},
        ...(dedupeKey ? { dedupeKey } : {}),
        ...(input.workspaceId ? { workspaceId: input.workspaceId } : {}),
        ...(shouldPassUserId ? { userId: input.userId } : {}),
      });
      if (result.ok && 'id' in result && result.id) ids.push(result.id);
    }
    return { ok: true as const, ids };
  } catch {
    return { ok: false as const, reason: 'internal' as const };
  }
}