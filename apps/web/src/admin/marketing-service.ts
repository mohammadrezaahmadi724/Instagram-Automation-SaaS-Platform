import {
  countSmsParts,
  defaultSmsMarketingWindow,
  isWithinSmsMarketingWindow,
  marketingHttpsReady,
  parseSegmentRules,
  validateMarketingSmsBody,
  type SegmentRules,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { writeAudit } from './audit';
import { previewSegment, resolveSegmentUsers } from '../marketing/segment-service';
import { enqueueCampaignDispatch } from '../marketing/campaign-queue';
import { dispatchQueuedEmail } from '../messaging/email-runtime';
import { enqueueEmailOutbound } from '../messaging/email-queue';
import { sendMarketingSms } from '../messaging/sms-runtime';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export async function listSegments() {
  const client = db();
  if (!client) return null;
  return client.segment.findMany({ orderBy: { updatedAt: 'desc' } });
}

export async function createSegment(actorUserId: string, input: { name: string; description?: string; rules: SegmentRules }) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  const row = await client.segment.create({
    data: {
      name: input.name.trim().slice(0, 80),
      description: input.description?.trim() || null,
      rulesJson: input.rules as object,
      createdByUserId: actorUserId,
    },
  });
  await writeAudit({ actorUserId, action: 'segment.create', targetType: 'segment', targetId: row.id });
  return { ok: true as const, data: { id: row.id } };
}

export async function previewSegmentAdmin(rules: unknown, channel: 'EMAIL' | 'SMS') {
  const parsed = parseSegmentRules(rules);
  if (!parsed) return { ok: false as const, status: 400, error: 'قوانین سگمنت معتبر نیست' };
  const preview = await previewSegment(parsed, channel);
  return { ok: true as const, data: preview };
}

export async function listCampaigns() {
  const client = db();
  if (!client) return null;
  return client.campaign.findMany({
    orderBy: { createdAt: 'desc' },
    include: { segment: { select: { name: true } } },
  });
}

export async function createCampaign(
  actorUserId: string,
  input: {
    name: string;
    channel: 'EMAIL' | 'SMS';
    purpose: 'ONBOARDING' | 'MARKETING';
    segmentId: string;
    emailSubject?: string;
    emailBodyHtml?: string;
    emailBodyText?: string;
    smsBody?: string;
  },
) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  if (input.channel === 'SMS' && input.smsBody) {
    const check = validateMarketingSmsBody(input.smsBody);
    if (!check.ok) return { ok: false as const, status: 400, error: check.error };
  }
  const row = await client.campaign.create({
    data: {
      name: input.name.trim().slice(0, 120),
      channel: input.channel,
      purpose: input.purpose,
      segmentId: input.segmentId,
      emailSubject: input.emailSubject ?? null,
      emailBodyHtml: input.emailBodyHtml ?? null,
      emailBodyText: input.emailBodyText ?? null,
      smsBody: input.smsBody ?? null,
      createdByUserId: actorUserId,
      status: 'DRAFT',
    },
  });
  await writeAudit({ actorUserId, action: 'campaign.create', targetType: 'campaign', targetId: row.id });
  return { ok: true as const, data: { id: row.id } };
}

async function materializeRecipients(campaignId: string, channel: 'EMAIL' | 'SMS') {
  const client = db();
  if (!client) return;
  const campaign = await client.campaign.findUnique({
    where: { id: campaignId },
    include: { segment: true },
  });
  if (!campaign) return;
  const rules = parseSegmentRules(campaign.segment.rulesJson);
  if (!rules) return;
  const { users } = await resolveSegmentUsers(rules);
  for (const user of users) {
    const destination = channel === 'EMAIL' ? user.email : user.phoneE164;
    if (!destination) continue;
    await client.campaignRecipient.upsert({
      where: { campaignId_userId: { campaignId, userId: user.id } },
      create: { campaignId, userId: user.id, destination, status: 'PENDING' },
      update: {},
    });
  }
}

export async function sendCampaignTest(actorUserId: string, campaignId: string, destination: string) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ارسال ممکن نشد' };
  const campaign = await client.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) return { ok: false as const, status: 404, error: 'کمپین پیدا نشد' };
  if (campaign.channel === 'EMAIL') {
    const message = await client.emailMessage.create({
      data: {
        kind: 'TEST',
        toEmail: destination.trim().toLowerCase(),
        subject: campaign.emailSubject ?? 'تست کمپین',
        bodyHtml: campaign.emailBodyHtml ?? '<p>تست</p>',
        bodyText: campaign.emailBodyText ?? 'تست',
        status: 'QUEUED',
        campaignId: campaign.id,
      },
    });
    const queued = await enqueueEmailOutbound(message.id);
    if (!queued) await dispatchQueuedEmail(message.id);
  } else if (campaign.smsBody) {
    await sendMarketingSms(destination, campaign.smsBody, { campaignId: campaign.id, kind: 'TEST' });
  }
  await client.campaign.update({
    where: { id: campaign.id },
    data: { testSentAt: new Date(), testSentByUserId: actorUserId },
  });
  return { ok: true as const };
}

export async function scheduleCampaign(actorUserId: string, campaignId: string, scheduledAt: Date) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'زمان‌بندی ممکن نشد' };
  const campaign = await client.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) return { ok: false as const, status: 404, error: 'کمپین پیدا نشد' };
  if (!campaign.testSentAt) {
    return { ok: false as const, status: 400, error: 'قبل از زمان‌بندی یک ارسال آزمایشی لازم است' };
  }
  if (!marketingHttpsReady(process.env.APP_URL) && campaign.purpose === 'MARKETING') {
    return { ok: false as const, status: 400, error: 'برای بازاریابی، APP_URL باید HTTPS با دامنه باشد' };
  }
  if (campaign.channel === 'SMS' && !isWithinSmsMarketingWindow(scheduledAt, defaultSmsMarketingWindow())) {
    return {
      ok: false as const,
      status: 400,
      error: 'زمان انتخاب‌شده خارج از بازهٔ مجاز پیامک (۰۹:۰۰ تا ۲۱:۰۰ تهران) است',
    };
  }
  await materializeRecipients(campaignId, campaign.channel);
  await client.campaign.update({
    where: { id: campaignId },
    data: { status: 'SCHEDULED', scheduledAt },
  });
  await enqueueCampaignDispatch(campaignId);
  await writeAudit({ actorUserId, action: 'campaign.schedule', targetType: 'campaign', targetId: campaignId });
  return { ok: true as const };
}

export function estimateSmsCampaignCost(body: string, recipients: number, pricePerPartRial?: number | null) {
  const parts = countSmsParts(body).parts;
  const price = pricePerPartRial ?? 0;
  return parts * recipients * price;
}