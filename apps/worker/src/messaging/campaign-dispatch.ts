import {
  decryptSecret,
  defaultSmsMarketingWindow,
  isWithinSmsMarketingWindow,
  productQueueNames,
  signUnsubscribeToken,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { buildSmsAdapter, dispatchMarketingText, type DispatchTarget, type SmsCredentials } from '@directora/messaging';
import type { Job } from 'bullmq';
import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

type CampaignJob = { campaignId: string };

function appUrl() {
  return (process.env.APP_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
}

function encryption() {
  const key = process.env.ENCRYPTION_KEY;
  const keyId = process.env.ENCRYPTION_KEY_ID;
  if (!key || !keyId) return null;
  return { key, keyId };
}

function decryptCredentials(row: { credentialsEnc: string; credentialsKeyId: string }): SmsCredentials {
  const keys = encryption();
  if (!keys) return {};
  try {
    const plain = decryptSecret(
      { keyId: row.credentialsKeyId, ciphertext: row.credentialsEnc },
      keys.key,
    );
    return JSON.parse(plain) as SmsCredentials;
  } catch {
    return {};
  }
}

async function buildMarketingSmsChain(db: ReturnType<typeof getPrisma>) {
  const rows = await db.smsProviderConfig.findMany({
    where: { isActive: true, adsLine: { not: null } },
    orderBy: { priority: 'asc' },
  });
  const chain: DispatchTarget[] = [];
  for (const row of rows) {
    if (!row.adsLine) continue;
    const adapter = buildSmsAdapter(
      {
        id: row.id,
        adapter: row.adapter as never,
        label: row.label,
        isActive: row.isActive,
        priority: row.priority,
        useAsFallback: row.useAsFallback,
        serviceLine: row.serviceLine,
        otpTemplate: row.otpTemplate,
        settingsJson: row.settingsJson as Record<string, unknown>,
      },
      decryptCredentials(row),
      { isProduction: process.env.NODE_ENV === 'production', verifiedAt: row.verifiedAt },
    );
    chain.push({
      providerId: row.id,
      adapter,
      serviceLine: row.serviceLine,
      adsLine: row.adsLine,
      adsAutoAppendsOptOut: row.adsAutoAppendsOptOut,
      otpTemplate: row.otpTemplate,
      isPrimary: chain.length === 0,
    });
  }
  return chain;
}

async function getSmsWindow(db: ReturnType<typeof getPrisma>) {
  const row = await db.systemSetting.findUnique({ where: { key: 'marketing.sms_window' } });
  const value = row?.valueJson as { start?: string; end?: string } | null;
  if (value?.start && value?.end) return { start: value.start, end: value.end };
  return defaultSmsMarketingWindow();
}

export async function processCampaignDispatchJob(job: Job<CampaignJob>, redis: Redis) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL missing');
  const db = getPrisma(url);
  const campaign = await db.campaign.findUnique({ where: { id: job.data.campaignId } });
  if (!campaign) return;
  if (campaign.status === 'CANCELED' || campaign.status === 'COMPLETED' || campaign.status === 'PAUSED') {
    return;
  }
  if (campaign.status === 'SCHEDULED') {
    if (campaign.scheduledAt && campaign.scheduledAt.getTime() > Date.now()) return;
    await db.campaign.update({
      where: { id: campaign.id },
      data: { status: 'SENDING', startedAt: new Date() },
    });
  }
  const window = await getSmsWindow(db);
  if (campaign.channel === 'SMS' && !isWithinSmsMarketingWindow(new Date(), window)) {
    return;
  }
  const batch = await db.campaignRecipient.findMany({
    where: { campaignId: campaign.id, status: 'PENDING' },
    take: campaign.rateLimitPerMinute,
    orderBy: { createdAt: 'asc' },
  });
  if (batch.length === 0) {
    const pending = await db.campaignRecipient.count({
      where: { campaignId: campaign.id, status: { in: ['PENDING', 'QUEUED'] } },
    });
    if (pending === 0) {
      await db.campaign.update({
        where: { id: campaign.id },
        data: { status: 'COMPLETED', finishedAt: new Date() },
      });
    }
    return;
  }
  const secret = process.env.AUTH_SECRET;
  const emailQueue = new Queue(productQueueNames.emailOutbound, {
    connection: redis.duplicate(),
  });
  const smsChain = campaign.channel === 'SMS' ? await buildMarketingSmsChain(db) : [];
  for (const recipient of batch) {
    const user = await db.user.findUnique({ where: { id: recipient.userId } });
    if (!user?.isActive) {
      await db.campaignRecipient.update({
        where: { id: recipient.id },
        data: { status: 'SKIPPED_NO_CONSENT' },
      });
      continue;
    }
    const consentPurpose =
      campaign.purpose === 'MARKETING' || campaign.purpose === 'ONBOARDING' ? campaign.purpose : null;
    if (!consentPurpose) {
      await db.campaignRecipient.update({ where: { id: recipient.id }, data: { status: 'SKIPPED_NO_CONSENT' } });
      continue;
    }
    const consent = await db.consentRecord.findFirst({
      where: {
        userId: user.id,
        channel: campaign.channel,
        purpose: consentPurpose,
      },
      orderBy: { createdAt: 'desc' },
    });
    if (consent?.status !== 'GRANTED') {
      await db.campaignRecipient.update({
        where: { id: recipient.id },
        data: { status: 'SKIPPED_NO_CONSENT' },
      });
      await db.campaign.update({ where: { id: campaign.id }, data: { skippedCount: { increment: 1 } } });
      continue;
    }
    if (campaign.channel === 'EMAIL') {
      const suppressed = await db.emailSuppression.findUnique({ where: { email: recipient.destination } });
      if (suppressed) {
        await db.campaignRecipient.update({
          where: { id: recipient.id },
          data: { status: 'SKIPPED_SUPPRESSED' },
        });
        continue;
      }
      let html = campaign.emailBodyHtml ?? '';
      let text = campaign.emailBodyText ?? '';
      if (secret && campaign.purpose === 'MARKETING') {
        const token = signUnsubscribeToken(
          { userId: user.id, email: recipient.destination, channel: 'EMAIL', purpose: 'MARKETING' },
          secret,
        );
        const footer = `\n<p><a href="${appUrl()}/unsubscribe/${encodeURIComponent(token)}">لغو عضویت</a></p>`;
        html = `${html}${footer}`;
        text = `${text}\nلغو: ${appUrl()}/unsubscribe/${token}`;
      }
      const message = await db.emailMessage.create({
        data: {
          kind: 'MARKETING',
          toEmail: recipient.destination,
          subject: campaign.emailSubject ?? campaign.name,
          bodyHtml: html,
          bodyText: text,
          status: 'QUEUED',
          userId: user.id,
          campaignId: campaign.id,
        },
      });
      await emailQueue.add('send', { emailMessageId: message.id }, { jobId: `email:${message.id}` });
      await db.campaignRecipient.update({
        where: { id: recipient.id },
        data: { status: 'QUEUED', emailMessageId: message.id },
      });
      await db.campaign.update({ where: { id: campaign.id }, data: { queuedCount: { increment: 1 } } });
      continue;
    }
    const optedOut = await db.smsOptOut.findUnique({ where: { phoneE164: recipient.destination } });
    if (optedOut || !campaign.smsBody) {
      await db.campaignRecipient.update({
        where: { id: recipient.id },
        data: { status: optedOut ? 'SKIPPED_SUPPRESSED' : 'FAILED' },
      });
      continue;
    }
    if (smsChain.length === 0) {
      await db.campaignRecipient.update({ where: { id: recipient.id }, data: { status: 'FAILED' } });
      continue;
    }
    try {
      const { result, providerId } = await dispatchMarketingText(smsChain, recipient.destination, campaign.smsBody);
      const sms = await db.smsMessage.create({
        data: {
          kind: 'MARKETING',
          toE164: recipient.destination,
          status: 'SENT',
          providerId,
          providerMessageId: result.providerMessageId ?? null,
          campaignId: campaign.id,
          sentAt: new Date(),
        },
      });
      await db.campaignRecipient.update({
        where: { id: recipient.id },
        data: { status: 'SENT', smsMessageId: sms.id, sentAt: new Date() },
      });
      await db.campaign.update({ where: { id: campaign.id }, data: { sentCount: { increment: 1 } } });
    } catch {
      await db.campaignRecipient.update({ where: { id: recipient.id }, data: { status: 'FAILED' } });
      await db.campaign.update({ where: { id: campaign.id }, data: { failedCount: { increment: 1 } } });
    }
  }
  await emailQueue.close();
  if (batch.length >= campaign.rateLimitPerMinute) {
    const campaignQueue = new Queue(productQueueNames.campaignDispatch, { connection: redis.duplicate() });
    await campaignQueue.add('dispatch', { campaignId: campaign.id }, { delay: 60_000 });
    await campaignQueue.close();
  }
}