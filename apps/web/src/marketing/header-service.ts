import {
  pickCmsForRender,
  unwrapLegacyCmsDocument,
  type SiteCmsEnvelope,
  type SiteHeaderContent,
} from '@directora/core';
import { backfillSiteHeaderSupportLink, getPrisma } from '@directora/db';
import { mergeSiteHeader } from './header-defaults';
import { parseSiteHeaderContent, siteHeaderContentSchema, siteHeaderEnvelopeSchema } from './header-cms-schema';

export const SITE_HEADER_SETTING_KEY = 'site.header';

let headerSupportBackfillAttempted = false;

function client(url: string | undefined) {
  if (!url) return null;
  return getPrisma(url);
}

async function maybeBackfillHeaderSupport(db: NonNullable<ReturnType<typeof client>>) {
  if (headerSupportBackfillAttempted) return;
  headerSupportBackfillAttempted = true;
  try {
    await backfillSiteHeaderSupportLink(db);
  } catch {
    /* ignore — mergeSiteHeader still repairs render */
  }
}

export async function readSiteHeaderEnvelope(
  databaseUrl: string | undefined,
): Promise<SiteCmsEnvelope<SiteHeaderContent>> {
  const db = client(databaseUrl);
  if (!db) return { published: null, draft: null };
  await maybeBackfillHeaderSupport(db);
  try {
    const row = await db.systemSetting.findUnique({ where: { key: SITE_HEADER_SETTING_KEY } });
    if (!row?.valueJson) return { published: null, draft: null };
    return unwrapLegacyCmsDocument(row.valueJson, parseSiteHeaderContent);
  } catch {
    return { published: null, draft: null };
  }
}

export async function loadSiteHeaderForRender(
  databaseUrl: string | undefined,
  options: { previewDraft: boolean },
): Promise<SiteHeaderContent> {
  const envelope = await readSiteHeaderEnvelope(databaseUrl);
  const picked = pickCmsForRender(envelope, options);
  return mergeSiteHeader(picked);
}

export async function readSiteHeaderAdmin(databaseUrl: string | undefined) {
  const envelope = await readSiteHeaderEnvelope(databaseUrl);
  return {
    envelope,
    draft: mergeSiteHeader(envelope.draft ?? envelope.published),
    published: mergeSiteHeader(envelope.published),
  };
}

export async function saveSiteHeaderDraft(
  databaseUrl: string,
  actorUserId: string,
  body: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = siteHeaderContentSchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: 'ساختار هدر نامعتبر است' };
  const db = client(databaseUrl);
  if (!db) return { ok: false, error: 'ذخیره ممکن نشد' };
  const existing = await readSiteHeaderEnvelope(databaseUrl);
  const next = siteHeaderEnvelopeSchema.parse({
    published: existing.published,
    draft: parsed.data,
  });
  await db.systemSetting.upsert({
    where: { key: SITE_HEADER_SETTING_KEY },
    create: {
      key: SITE_HEADER_SETTING_KEY,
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

export async function publishSiteHeader(
  databaseUrl: string,
  actorUserId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const envelope = await readSiteHeaderEnvelope(databaseUrl);
  const draft = envelope.draft ?? envelope.published;
  if (!draft) return { ok: false, error: 'پیش‌نویسی برای انتشار وجود ندارد' };
  const parsed = siteHeaderContentSchema.safeParse(draft);
  if (!parsed.success) return { ok: false, error: 'پیش‌نویس هدر نامعتبر است' };
  const db = client(databaseUrl);
  if (!db) return { ok: false, error: 'ذخیره ممکن نشد' };
  const next = { draft: parsed.data, published: parsed.data };
  await db.systemSetting.upsert({
    where: { key: SITE_HEADER_SETTING_KEY },
    create: {
      key: SITE_HEADER_SETTING_KEY,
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