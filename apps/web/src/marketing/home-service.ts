import {
  mergeHomeSections,
  pickCmsForRender,
  unwrapLegacyCmsDocument,
  type HomeCmsDocument,
  type HomeSectionView,
  type SiteCmsEnvelope,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { HOME_SECTION_DEFAULTS } from './home-defaults';
import { homeCmsEnvelopeSchema, homeCmsSchema, parseHomeCms } from './home-cms-schema';

export const SITE_HOME_SETTING_KEY = 'site.home';

function client(url: string | undefined) {
  if (!url) return null;
  return getPrisma(url);
}

export async function readHomeCmsEnvelope(
  databaseUrl: string | undefined,
): Promise<SiteCmsEnvelope<HomeCmsDocument>> {
  const db = client(databaseUrl);
  if (!db) return { published: null, draft: null };
  try {
    const row = await db.systemSetting.findUnique({ where: { key: SITE_HOME_SETTING_KEY } });
    if (!row?.valueJson) return { published: null, draft: null };
    return unwrapLegacyCmsDocument(row.valueJson, parseHomeCms);
  } catch {
    return { published: null, draft: null };
  }
}

export async function loadHomeCmsForRender(
  databaseUrl: string | undefined,
  options: { previewDraft: boolean },
): Promise<HomeCmsDocument | null> {
  const envelope = await readHomeCmsEnvelope(databaseUrl);
  return pickCmsForRender(envelope, options);
}

export async function loadHomeSections(
  databaseUrl: string | undefined,
  options?: { previewDraft: boolean },
): Promise<HomeSectionView[]> {
  const cms = await loadHomeCmsForRender(databaseUrl, { previewDraft: options?.previewDraft ?? false });
  return mergeHomeSections(HOME_SECTION_DEFAULTS, cms);
}

/** @deprecated استفادهٔ ادمین — envelope را بخوانید */
export async function readHomeCms(databaseUrl: string | undefined): Promise<HomeCmsDocument | null> {
  const admin = await readHomeCmsAdmin(databaseUrl);
  return admin.draft;
}

export async function readHomeCmsAdmin(databaseUrl: string | undefined) {
  const envelope = await readHomeCmsEnvelope(databaseUrl);
  const draft = envelope.draft ?? envelope.published ?? {};
  const published = envelope.published ?? envelope.draft ?? null;
  return { envelope, draft, published };
}

export async function saveHomeCms(
  databaseUrl: string,
  actorUserId: string,
  body: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = homeCmsSchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: 'ساختار CMS نامعتبر است' };
  const db = client(databaseUrl);
  if (!db) return { ok: false, error: 'ذخیره ممکن نشد' };
  const existing = await readHomeCmsEnvelope(databaseUrl);
  const next = homeCmsEnvelopeSchema.parse({
    published: existing.published,
    draft: parsed.data,
  });
  await db.systemSetting.upsert({
    where: { key: SITE_HOME_SETTING_KEY },
    create: {
      key: SITE_HOME_SETTING_KEY,
      valueJson: next as object,
      updatedByUserId: actorUserId,
    },
    update: {
      valueJson: next as object,
      updatedByUserId: actorUserId,
    },
  });
  return { ok: true };
}

export async function publishHomeCms(
  databaseUrl: string,
  actorUserId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const envelope = await readHomeCmsEnvelope(databaseUrl);
  const draft = envelope.draft ?? envelope.published;
  if (!draft) return { ok: false, error: 'پیش‌نویسی برای انتشار وجود ندارد' };
  const parsed = homeCmsSchema.safeParse(draft);
  if (!parsed.success) return { ok: false, error: 'پیش‌نویس صفحهٔ اصلی نامعتبر است' };
  const db = client(databaseUrl);
  if (!db) return { ok: false, error: 'ذخیره ممکن نشد' };
  const next = { draft: parsed.data, published: parsed.data };
  await db.systemSetting.upsert({
    where: { key: SITE_HOME_SETTING_KEY },
    create: {
      key: SITE_HOME_SETTING_KEY,
      valueJson: next as object,
      updatedByUserId: actorUserId,
    },
    update: {
      valueJson: next as object,
      updatedByUserId: actorUserId,
    },
  });
  return { ok: true };
}