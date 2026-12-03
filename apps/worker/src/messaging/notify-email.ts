import {
  addEmailOutboundJob,
  defaultEmailTemplates,
  notificationEventByKey,
  smsEventByKey,
  productQueueNames,
  type NotifySmsInput,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { buildNotificationEmail } from '@directora/messaging';
import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export type NotifyEmailWorkerInput = {
  eventKey: string;
  workspaceId?: string;
  superAdmins?: boolean;
  userId?: string;
  toEmail?: string;
  vars?: Record<string, string>;
  dedupeKey?: string;
};

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function appUrl() {
  return (process.env.APP_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
}

function brandName() {
  return process.env.BRAND_NAME?.trim() || 'دایرکتورا';
}

function normalizeEmail(value: string) {
  const v = value.trim().toLowerCase();
  return v.includes('@') ? v : '';
}

async function channelEnabled(eventKey: string, mandatory: boolean) {
  if (mandatory) return true;
  const client = db();
  if (!client) return false;
  const row = await client.notificationEventSetting.findUnique({ where: { eventKey } });
  if (!row) {
    const def = notificationEventByKey(eventKey);
    return def?.defaultEnabled.EMAIL ?? false;
  }
  return row.emailEnabled;
}

async function resolveEmails(input: NotifyEmailWorkerInput): Promise<string[]> {
  const client = db();
  if (!client) return [];
  const smsDef = smsEventByKey(input.eventKey);
  if (!smsDef) return [];
  if (input.toEmail) {
    const e = normalizeEmail(input.toEmail);
    return e ? [e] : [];
  }
  if (input.superAdmins || smsDef.audience === 'SUPER_ADMIN') {
    const rows = await client.user.findMany({
      where: { isSuperAdmin: true, isActive: true, email: { not: null } },
      select: { email: true },
    });
    return rows.map((r) => r.email).filter((e): e is string => Boolean(e));
  }
  if (smsDef.audience === 'USER' && input.userId) {
    const user = await client.user.findUnique({
      where: { id: input.userId },
      select: { email: true, isActive: true },
    });
    if (!user?.email || !user.isActive) return [];
    return [user.email];
  }
  if (
    (smsDef.audience === 'WORKSPACE_OWNER' || smsDef.audience === 'WORKSPACE_ADMINS') &&
    input.workspaceId
  ) {
    const roles =
      smsDef.audience === 'WORKSPACE_OWNER' ? (['OWNER'] as const) : (['OWNER', 'ADMIN'] as const);
    const memberships = await client.membership.findMany({
      where: { workspaceId: input.workspaceId, role: { in: [...roles] } },
      include: { user: { select: { email: true, isActive: true } } },
    });
    const set = new Set<string>();
    for (const item of memberships) {
      if (item.user.isActive && item.user.email) set.add(item.user.email);
    }
    return [...set];
  }
  return [];
}

export async function notifyEmailWorker(redis: Redis, input: NotifyEmailWorkerInput) {
  const def = notificationEventByKey(input.eventKey);
  if (!def) return;
  const smsDef = smsEventByKey(input.eventKey);
  if (!smsDef) return;
  const client = db();
  if (!client) return;
  const mandatoryEmail = Boolean(def.mandatory.EMAIL);
  const sendEmail = await channelEnabled(input.eventKey, mandatoryEmail);
  if (!sendEmail) return;

  const emails = await resolveEmails(input);
  if (emails.length === 0) return;

  const defaults = defaultEmailTemplates[input.eventKey];
  if (!defaults) return;

  const queue = new Queue(productQueueNames.emailOutbound, { connection: redis });
  try {
    for (const rawEmail of emails) {
      const email = normalizeEmail(rawEmail);
      if (!email) continue;
      const dedupeKey =
        input.dedupeKey && emails.length > 1 ? `${input.dedupeKey}:${email}` : input.dedupeKey;
      if (dedupeKey) {
        const existing = await client.emailMessage.findUnique({ where: { dedupeKey } });
        if (existing) continue;
      }
      const suppressed = await client.emailSuppression.findUnique({ where: { email } });
      if (suppressed) {
        await client.emailMessage.create({
          data: {
            kind: 'TRANSACTIONAL',
            eventKey: input.eventKey,
            toEmail: email,
            subject: '(suppressed)',
            bodyHtml: '',
            bodyText: '',
            status: 'SUPPRESSED',
            workspaceId: input.workspaceId ?? null,
            dedupeKey: dedupeKey ?? null,
          },
        });
        continue;
      }
      const vars: Record<string, string> = {
        brandName: brandName(),
        ...(input.vars ?? {}),
      };
      if (!vars.ctaLabel && defaults.ctaLabel) vars.ctaLabel = defaults.ctaLabel;
      const tplRow = await client.emailTemplate.findUnique({ where: { eventKey: input.eventKey } });
      const useRow = Boolean(tplRow?.isActive);
      const tplSource = useRow
        ? {
            subject: tplRow!.subject,
            bodyHtml: tplRow!.bodyHtml,
            bodyText: tplRow!.bodyText,
            ...(tplRow!.preheader ? { preheader: tplRow!.preheader } : {}),
            ...(tplRow!.ctaLabel ? { ctaLabel: tplRow!.ctaLabel } : {}),
          }
        : defaults;
      const built = buildNotificationEmail({
        template: tplSource,
        vars,
        appUrl: appUrl(),
        variant: def.variant,
      });
      const message = await client.emailMessage.create({
        data: {
          kind: 'TRANSACTIONAL',
          eventKey: input.eventKey,
          toEmail: email,
          subject: built.subject,
          bodyHtml: built.bodyHtml,
          bodyText: built.bodyText,
          status: 'QUEUED',
          workspaceId: input.workspaceId ?? null,
          dedupeKey: dedupeKey ?? null,
        },
      });
      await addEmailOutboundJob(queue, message.id);
    }
  } finally {
    await queue.close();
  }
}

// سازگاری با امضای مشابه SMS در worker
export async function notifyEmailWorkerFromSmsInput(redis: Redis, input: NotifySmsInput) {
  await notifyEmailWorker(redis, {
    eventKey: input.eventKey,
    ...(input.workspaceId ? { workspaceId: input.workspaceId } : {}),
    ...(input.superAdmins ? { superAdmins: input.superAdmins } : {}),
    ...(input.userId ? { userId: input.userId } : {}),
    vars: input.vars ?? {},
    ...(input.dedupeKey ? { dedupeKey: input.dedupeKey } : {}),
  });
}