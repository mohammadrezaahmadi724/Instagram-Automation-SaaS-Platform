import {
  DEFAULT_PRIVACY_PUBLISHED,
  DEFAULT_TERMS_PUBLISHED,
  pickCmsForRender,
  unwrapLegacyCmsDocument,
  type LegalPageDocument,
  type SiteCmsEnvelope,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { z } from 'zod';

export const SITE_TERMS_KEY = 'site.terms';
export const SITE_PRIVACY_KEY = 'site.privacy';

const legalSchema = z.object({
  title: z.string().max(200).optional(),
  body: z.string().max(50000).optional(),
});

const envelopeSchema = z.object({
  published: legalSchema.nullable().optional(),
  draft: legalSchema.nullable().optional(),
});

function client(url: string | undefined) {
  if (!url) return null;
  return getPrisma(url);
}

async function readEnvelope(
  databaseUrl: string | undefined,
  key: string,
  fallback: LegalPageDocument,
): Promise<SiteCmsEnvelope<LegalPageDocument>> {
  const db = client(databaseUrl);
  if (!db) return { published: fallback, draft: null };
  try {
    const row = await db.systemSetting.findUnique({ where: { key } });
    if (!row?.valueJson) return { published: fallback, draft: null };
    return unwrapLegacyCmsDocument(row.valueJson, (value) => legalSchema.parse(value) as LegalPageDocument);
  } catch {
    return { published: fallback, draft: null };
  }
}

export async function readTermsAdmin(databaseUrl: string | undefined) {
  const envelope = await readEnvelope(databaseUrl, SITE_TERMS_KEY, DEFAULT_TERMS_PUBLISHED);
  const draft = envelope.draft ?? envelope.published ?? DEFAULT_TERMS_PUBLISHED;
  return { envelope, draft, published: envelope.published ?? DEFAULT_TERMS_PUBLISHED };
}

export async function readPrivacyAdmin(databaseUrl: string | undefined) {
  const envelope = await readEnvelope(databaseUrl, SITE_PRIVACY_KEY, DEFAULT_PRIVACY_PUBLISHED);
  const draft = envelope.draft ?? envelope.published ?? DEFAULT_PRIVACY_PUBLISHED;
  return { envelope, draft, published: envelope.published ?? DEFAULT_PRIVACY_PUBLISHED };
}

export async function loadTermsForRender(databaseUrl: string | undefined, previewDraft: boolean) {
  const envelope = await readEnvelope(databaseUrl, SITE_TERMS_KEY, DEFAULT_TERMS_PUBLISHED);
  return pickCmsForRender(envelope, { previewDraft }) ?? DEFAULT_TERMS_PUBLISHED;
}

export async function loadPrivacyForRender(databaseUrl: string | undefined, previewDraft: boolean) {
  const envelope = await readEnvelope(databaseUrl, SITE_PRIVACY_KEY, DEFAULT_PRIVACY_PUBLISHED);
  return pickCmsForRender(envelope, { previewDraft }) ?? DEFAULT_PRIVACY_PUBLISHED;
}

async function saveDraft(
  databaseUrl: string,
  actorUserId: string,
  key: string,
  body: unknown,
  readEnv: () => Promise<SiteCmsEnvelope<LegalPageDocument>>,
) {
  const parsed = legalSchema.safeParse(body);
  if (!parsed.success) return { ok: false as const, error: 'ساختار صفحه نامعتبر است' };
  const db = client(databaseUrl);
  if (!db) return { ok: false as const, error: 'ذخیره ممکن نشد' };
  const existing = await readEnv();
  const next = envelopeSchema.parse({ published: existing.published, draft: parsed.data });
  await db.systemSetting.upsert({
    where: { key },
    create: { key, valueJson: next as object, updatedByUserId: actorUserId },
    update: { valueJson: next as object, updatedByUserId: actorUserId },
  });
  return { ok: true as const };
}

async function publish(databaseUrl: string, actorUserId: string, key: string, readEnv: () => Promise<SiteCmsEnvelope<LegalPageDocument>>, fallback: LegalPageDocument) {
  const db = client(databaseUrl);
  if (!db) return { ok: false as const, error: 'انتشار ممکن نشد' };
  const existing = await readEnv();
  const draft = existing.draft ?? existing.published ?? fallback;
  const next = envelopeSchema.parse({ published: draft, draft });
  await db.systemSetting.upsert({
    where: { key },
    create: { key, valueJson: next as object, updatedByUserId: actorUserId },
    update: { valueJson: next as object, updatedByUserId: actorUserId },
  });
  return { ok: true as const };
}

export const saveTermsDraft = (url: string, actor: string, body: unknown) =>
  saveDraft(url, actor, SITE_TERMS_KEY, body, () => readEnvelope(url, SITE_TERMS_KEY, DEFAULT_TERMS_PUBLISHED));
export const publishTerms = (url: string, actor: string) =>
  publish(url, actor, SITE_TERMS_KEY, () => readEnvelope(url, SITE_TERMS_KEY, DEFAULT_TERMS_PUBLISHED), DEFAULT_TERMS_PUBLISHED);
export const savePrivacyDraft = (url: string, actor: string, body: unknown) =>
  saveDraft(url, actor, SITE_PRIVACY_KEY, body, () => readEnvelope(url, SITE_PRIVACY_KEY, DEFAULT_PRIVACY_PUBLISHED));
export const publishPrivacy = (url: string, actor: string) =>
  publish(url, actor, SITE_PRIVACY_KEY, () => readEnvelope(url, SITE_PRIVACY_KEY, DEFAULT_PRIVACY_PUBLISHED), DEFAULT_PRIVACY_PUBLISHED);