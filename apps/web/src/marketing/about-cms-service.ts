import {
  DEFAULT_ABOUT_DRAFT,
  pickCmsForRender,
  unwrapLegacyCmsDocument,
  type AboutCmsDocument,
  type SiteCmsEnvelope,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { z } from 'zod';

export const SITE_ABOUT_SETTING_KEY = 'site.about';
export const SITE_REFUND_SETTING_KEY = 'site.refund_policy';

const sectionSchema = z.object({
  title: z.string().max(200).optional(),
  body: z.string().max(8000).optional(),
  bullets: z.array(z.string().max(500)).max(20).optional(),
});

const aboutSchema = z.object({
  heroTitle: z.string().max(200).optional(),
  heroSubtitle: z.string().max(400).optional(),
  intro: sectionSchema.optional(),
  mission: sectionSchema.optional(),
  whyDirectora: sectionSchema.optional(),
});

const envelopeSchema = z.object({
  published: aboutSchema.nullable().optional(),
  draft: aboutSchema.nullable().optional(),
});

const refundSchema = z.object({
  title: z.string().max(200).optional(),
  body: z.string().max(12000).optional(),
});

const refundEnvelopeSchema = z.object({
  published: refundSchema.nullable().optional(),
  draft: refundSchema.nullable().optional(),
});

function client(url: string | undefined) {
  if (!url) return null;
  return getPrisma(url);
}

export async function readAboutEnvelope(databaseUrl: string | undefined): Promise<SiteCmsEnvelope<AboutCmsDocument>> {
  const db = client(databaseUrl);
  if (!db) return { published: null, draft: null };
  try {
    const row = await db.systemSetting.findUnique({ where: { key: SITE_ABOUT_SETTING_KEY } });
    if (!row?.valueJson) return { published: null, draft: DEFAULT_ABOUT_DRAFT };
    return unwrapLegacyCmsDocument(row.valueJson, (value) => aboutSchema.parse(value) as AboutCmsDocument);
  } catch {
    return { published: null, draft: DEFAULT_ABOUT_DRAFT };
  }
}

export async function readAboutAdmin(databaseUrl: string | undefined) {
  const envelope = await readAboutEnvelope(databaseUrl);
  const draft = envelope.draft ?? envelope.published ?? DEFAULT_ABOUT_DRAFT;
  return { envelope, draft, published: envelope.published };
}

export async function readRefundAdmin(databaseUrl: string | undefined) {
  const envelope = await readRefundEnvelope(databaseUrl);
  const raw = envelope.draft ?? envelope.published ?? { title: 'شرایط خرید و بازگشت وجه', body: '' };
  const draft: { title?: string; body?: string } = {};
  if (raw.title) draft.title = raw.title;
  if (raw.body) draft.body = raw.body;
  return { envelope, draft, published: envelope.published };
}

export async function loadAboutForRender(databaseUrl: string | undefined, previewDraft: boolean) {
  const envelope = await readAboutEnvelope(databaseUrl);
  const picked = pickCmsForRender(envelope, { previewDraft });
  return picked ?? DEFAULT_ABOUT_DRAFT;
}

export async function saveAboutDraft(databaseUrl: string, actorUserId: string, body: unknown) {
  const parsed = aboutSchema.safeParse(body);
  if (!parsed.success) return { ok: false as const, error: 'ساختار دربارهٔ ما نامعتبر است' };
  const db = client(databaseUrl);
  if (!db) return { ok: false as const, error: 'ذخیره ممکن نشد' };
  const existing = await readAboutEnvelope(databaseUrl);
  const next = envelopeSchema.parse({ published: existing.published, draft: parsed.data });
  await db.systemSetting.upsert({
    where: { key: SITE_ABOUT_SETTING_KEY },
    create: { key: SITE_ABOUT_SETTING_KEY, valueJson: next as object, updatedByUserId: actorUserId },
    update: { valueJson: next as object, updatedByUserId: actorUserId },
  });
  return { ok: true as const };
}

export async function publishAbout(databaseUrl: string, actorUserId: string) {
  const db = client(databaseUrl);
  if (!db) return { ok: false as const, error: 'انتشار ممکن نشد' };
  const existing = await readAboutEnvelope(databaseUrl);
  const draft = existing.draft ?? existing.published ?? DEFAULT_ABOUT_DRAFT;
  const next = envelopeSchema.parse({ published: draft, draft });
  await db.systemSetting.upsert({
    where: { key: SITE_ABOUT_SETTING_KEY },
    create: { key: SITE_ABOUT_SETTING_KEY, valueJson: next as object, updatedByUserId: actorUserId },
    update: { valueJson: next as object, updatedByUserId: actorUserId },
  });
  return { ok: true as const };
}

export async function readRefundEnvelope(databaseUrl: string | undefined) {
  const db = client(databaseUrl);
  if (!db) return { published: null, draft: null };
  try {
    const row = await db.systemSetting.findUnique({ where: { key: SITE_REFUND_SETTING_KEY } });
    if (!row?.valueJson) {
      return {
        published: null,
        draft: {
          title: 'شرایط خرید و بازگشت وجه',
          body: 'پیش‌نویس — متن حقوقی نهایی را قبل از انتشار وارد کنید.',
        },
      };
    }
    return unwrapLegacyCmsDocument(row.valueJson, (value) => refundSchema.parse(value));
  } catch {
    return { published: null, draft: null };
  }
}

export async function loadRefundForRender(databaseUrl: string | undefined, previewDraft: boolean) {
  const envelope = await readRefundEnvelope(databaseUrl);
  const picked = pickCmsForRender(envelope, { previewDraft });
  return picked ?? { title: 'شرایط خرید و بازگشت وجه', body: '' };
}

export async function saveRefundDraft(databaseUrl: string, actorUserId: string, body: unknown) {
  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) return { ok: false as const, error: 'ساختار نامعتبر است' };
  const db = client(databaseUrl);
  if (!db) return { ok: false as const, error: 'ذخیره ممکن نشد' };
  const existing = await readRefundEnvelope(databaseUrl);
  const next = refundEnvelopeSchema.parse({ published: existing.published, draft: parsed.data });
  await db.systemSetting.upsert({
    where: { key: SITE_REFUND_SETTING_KEY },
    create: { key: SITE_REFUND_SETTING_KEY, valueJson: next as object, updatedByUserId: actorUserId },
    update: { valueJson: next as object, updatedByUserId: actorUserId },
  });
  return { ok: true as const };
}

export async function publishRefund(databaseUrl: string, actorUserId: string) {
  const db = client(databaseUrl);
  if (!db) return { ok: false as const, error: 'انتشار ممکن نشد' };
  const existing = await readRefundEnvelope(databaseUrl);
  const draft = existing.draft ?? existing.published;
  if (!draft) return { ok: false as const, error: 'پیش‌نویسی برای انتشار نیست' };
  const next = refundEnvelopeSchema.parse({ published: draft, draft });
  await db.systemSetting.upsert({
    where: { key: SITE_REFUND_SETTING_KEY },
    create: { key: SITE_REFUND_SETTING_KEY, valueJson: next as object, updatedByUserId: actorUserId },
    update: { valueJson: next as object, updatedByUserId: actorUserId },
  });
  return { ok: true as const };
}