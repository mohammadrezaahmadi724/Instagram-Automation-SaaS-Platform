import {
  defaultEmailTemplates,
  notificationEventByKey,
  type NotificationChannel,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { buildNotificationEmail } from '@directora/messaging';
import { normalizeEmail } from '../auth/email-normalize';
import { resolvePublicAppUrl } from '../config/app-url';
import { enqueueEmailOutbound } from '../messaging/email-queue';

export type EmitNotificationInput = {
  eventKey: string;
  toEmail: string;
  vars?: Record<string, string>;
  userId?: string;
  workspaceId?: string;
  dedupeKey?: string;
  kind?: 'TRANSACTIONAL' | 'MARKETING' | 'TEST';
};

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function brandName() {
  return process.env.BRAND_NAME?.trim() || 'دایرکتورا';
}

async function channelEnabled(eventKey: string, channel: NotificationChannel, mandatory: boolean) {
  if (mandatory) return true;
  const client = db();
  if (!client) return false;
  const row = await client.notificationEventSetting.findUnique({ where: { eventKey } });
  if (!row) {
    const def = notificationEventByKey(eventKey);
    if (!def) return false;
    return def.defaultEnabled[channel];
  }
  if (channel === 'EMAIL') return row.emailEnabled;
  if (channel === 'SMS') return row.smsEnabled;
  return row.inappEnabled;
}

export async function emitNotification(input: EmitNotificationInput) {
  const client = db();
  if (!client) return { ok: false as const, reason: 'no_db' as const };
  const def = notificationEventByKey(input.eventKey);
  if (!def) return { ok: false as const, reason: 'unknown_event' as const };
  const email = normalizeEmail(input.toEmail);
  if (!email) return { ok: false as const, reason: 'invalid_email' as const };

  const mandatoryEmail = Boolean(def.mandatory.EMAIL);
  const sendEmail = await channelEnabled(input.eventKey, 'EMAIL', mandatoryEmail);
  if (!sendEmail) return { ok: true as const, skipped: 'email_disabled' as const };
  if ((input.kind ?? 'TRANSACTIONAL') === 'MARKETING' && input.userId) {
    const { latestConsentStatus } = await import('../marketing/consent-service');
    const allowed = await latestConsentStatus({
      userId: input.userId,
      email,
      channel: 'EMAIL',
      purpose: 'MARKETING',
    });
    if (!allowed) return { ok: true as const, skipped: 'no_consent' as const };
  }

  const suppressed = await client.emailSuppression.findUnique({ where: { email } });
  if (suppressed && input.kind !== 'TEST') {
    await client.emailMessage.create({
      data: {
        kind: input.kind ?? 'TRANSACTIONAL',
        eventKey: input.eventKey,
        toEmail: email,
        subject: '(suppressed)',
        bodyHtml: '',
        bodyText: '',
        status: 'SUPPRESSED',
        userId: input.userId ?? null,
        workspaceId: input.workspaceId ?? null,
        dedupeKey: input.dedupeKey ?? null,
      },
    });
    return { ok: true as const, suppressed: true as const };
  }

  if (input.dedupeKey) {
    const existing = await client.emailMessage.findUnique({ where: { dedupeKey: input.dedupeKey } });
    if (existing) return { ok: true as const, deduped: true as const, id: existing.id };
  }

  const vars: Record<string, string> = {
    brandName: brandName(),
    ...(input.vars ?? {}),
  };

  const templateRow = await client.emailTemplate.findUnique({ where: { eventKey: input.eventKey } });
  const defaults = defaultEmailTemplates[input.eventKey];
  const useRow = Boolean(templateRow?.isActive);
  const row = templateRow;
  const tplSource: NonNullable<typeof defaults> =
    useRow && row
      ? {
          subject: row.subject,
          bodyHtml: row.bodyHtml,
          bodyText: row.bodyText,
          ...(row.preheader ? { preheader: row.preheader } : {}),
          ...(row.ctaLabel ? { ctaLabel: row.ctaLabel } : {}),
        }
      : (defaults as NonNullable<typeof defaults>);
  if (!tplSource?.subject || !tplSource.bodyHtml || !tplSource.bodyText) {
    return { ok: false as const, reason: 'no_template' as const };
  }
  if (!vars.ctaLabel && tplSource.ctaLabel) {
    vars.ctaLabel = tplSource.ctaLabel;
  }

  // لایوت برند هنگام ساخت پیام اعمال می‌شود؛ ردیف DB فقط بدنهٔ داخلی را override می‌کند.
  const appUrl = resolvePublicAppUrl();
  const built = buildNotificationEmail({
    template: tplSource,
    vars,
    appUrl,
    variant: def.variant,
  });
  const subject = built.subject;
  const bodyHtml = built.bodyHtml;
  const bodyText = built.bodyText;

  const message = await client.emailMessage.create({
    data: {
      kind: input.kind ?? 'TRANSACTIONAL',
      eventKey: input.eventKey,
      toEmail: email,
      subject,
      bodyHtml,
      bodyText,
      status: 'QUEUED',
      userId: input.userId ?? null,
      workspaceId: input.workspaceId ?? null,
      dedupeKey: input.dedupeKey ?? null,
    },
  });

  const queued = await enqueueEmailOutbound(message.id);
  if (!queued) {
    const { dispatchQueuedEmail } = await import('../messaging/email-runtime');
    await dispatchQueuedEmail(message.id);
  }

  const sendInapp = await channelEnabled(input.eventKey, 'INAPP', Boolean(def.mandatory.INAPP));
  if (sendInapp && input.userId) {
    await client.inAppNotification.create({
      data: {
        userId: input.userId,
        workspaceId: input.workspaceId ?? null,
        eventKey: input.eventKey,
        titleFa: subject.slice(0, 120),
        bodyFa: bodyText.slice(0, 500),
        href: input.vars?.actionUrl ?? null,
      },
    });
  }

  return { ok: true as const, id: message.id };
}