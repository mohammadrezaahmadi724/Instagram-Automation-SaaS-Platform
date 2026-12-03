import {
  DEFAULT_ENAMAD_BADGE_HTML,
  DEFAULT_SITE_BUSINESS,
  mergeSiteFooter,
  parseSiteBusinessInfo,
  parseTrustBadgesSetting,
  sanitizeTrustBadgeHtml,
  type SiteBusinessInfo,
  type SiteFooterContent,
  type TrustBadgeSlots,
} from '@directora/core';
import { getPrisma } from '@directora/db';

export const SITE_BUSINESS_KEY = 'site.business';
export const SITE_TRUST_BADGES_KEY = 'site.trust_badges';
export const SITE_FOOTER_KEY = 'site.footer';

function client(url: string | undefined) {
  if (!url) return null;
  return getPrisma(url);
}

export async function readSiteBusiness(databaseUrl: string | undefined): Promise<SiteBusinessInfo> {
  const db = client(databaseUrl);
  if (!db) return { ...DEFAULT_SITE_BUSINESS };
  try {
    const row = await db.systemSetting.findUnique({ where: { key: SITE_BUSINESS_KEY } });
    const parsed = parseSiteBusinessInfo(row?.valueJson ?? {}, { partial: true });
    return parsed.ok ? parsed.data : { ...DEFAULT_SITE_BUSINESS };
  } catch {
    return { ...DEFAULT_SITE_BUSINESS };
  }
}

export async function saveSiteBusiness(
  databaseUrl: string,
  actorUserId: string,
  body: unknown,
): Promise<{ ok: true; data: SiteBusinessInfo } | { ok: false; error: string }> {
  const parsed = parseSiteBusinessInfo(body);
  if (!parsed.ok) return parsed;
  const db = client(databaseUrl);
  if (!db) return { ok: false, error: 'ذخیره ممکن نشد' };
  await db.systemSetting.upsert({
    where: { key: SITE_BUSINESS_KEY },
    create: { key: SITE_BUSINESS_KEY, valueJson: parsed.data as object, updatedByUserId: actorUserId },
    update: { valueJson: parsed.data as object, updatedByUserId: actorUserId },
  });
  return { ok: true, data: parsed.data };
}

export type TrustBadgesStored = {
  enamadHtml: string;
  samandehiHtml: string;
};

export async function readTrustBadges(databaseUrl: string | undefined): Promise<TrustBadgesStored> {
  const db = client(databaseUrl);
  if (!db) return { enamadHtml: DEFAULT_ENAMAD_BADGE_HTML, samandehiHtml: '' };
  try {
    const row = await db.systemSetting.findUnique({ where: { key: SITE_TRUST_BADGES_KEY } });
    const slots = parseTrustBadgesSetting(row?.valueJson);
    return {
      enamadHtml: slots.enamadHtml || DEFAULT_ENAMAD_BADGE_HTML,
      samandehiHtml: slots.samandehiHtml ?? '',
    };
  } catch {
    return { enamadHtml: DEFAULT_ENAMAD_BADGE_HTML, samandehiHtml: '' };
  }
}

export async function saveTrustBadges(
  databaseUrl: string,
  actorUserId: string,
  body: unknown,
): Promise<{ ok: true; data: TrustBadgesStored } | { ok: false; error: string }> {
  const record = body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  if (!record) return { ok: false, error: 'داده نامعتبر است' };
  const enamadRaw = typeof record.enamadHtml === 'string' ? record.enamadHtml : '';
  const samandehiRaw = typeof record.samandehiHtml === 'string' ? record.samandehiHtml : '';
  const enamad = enamadRaw.trim() ? sanitizeTrustBadgeHtml(enamadRaw) : { ok: true as const, html: '' };
  if (!enamad.ok) return { ok: false, error: enamad.error };
  const samandehi = samandehiRaw.trim() ? sanitizeTrustBadgeHtml(samandehiRaw) : { ok: true as const, html: '' };
  if (!samandehi.ok) return { ok: false, error: samandehi.error };
  const data: TrustBadgesStored = {
    enamadHtml: enamad.html || DEFAULT_ENAMAD_BADGE_HTML,
    samandehiHtml: samandehi.html,
  };
  const db = client(databaseUrl);
  if (!db) return { ok: false, error: 'ذخیره ممکن نشد' };
  await db.systemSetting.upsert({
    where: { key: SITE_TRUST_BADGES_KEY },
    create: { key: SITE_TRUST_BADGES_KEY, valueJson: data as object, updatedByUserId: actorUserId },
    update: { valueJson: data as object, updatedByUserId: actorUserId },
  });
  return { ok: true, data };
}

export async function readSiteFooter(databaseUrl: string | undefined): Promise<SiteFooterContent> {
  const db = client(databaseUrl);
  if (!db) return mergeSiteFooter(undefined);
  try {
    const row = await db.systemSetting.findUnique({ where: { key: SITE_FOOTER_KEY } });
    const raw = row?.valueJson && typeof row.valueJson === 'object' ? (row.valueJson as SiteFooterContent) : undefined;
    return mergeSiteFooter(raw);
  } catch {
    return mergeSiteFooter(undefined);
  }
}

export async function saveSiteFooter(
  databaseUrl: string,
  actorUserId: string,
  body: unknown,
): Promise<{ ok: true; data: SiteFooterContent } | { ok: false; error: string }> {
  const record = body && typeof body === 'object' && !Array.isArray(body) ? (body as SiteFooterContent) : null;
  if (!record) return { ok: false, error: 'داده نامعتبر است' };
  const data = mergeSiteFooter(record);
  const db = client(databaseUrl);
  if (!db) return { ok: false, error: 'ذخیره ممکن نشد' };
  await db.systemSetting.upsert({
    where: { key: SITE_FOOTER_KEY },
    create: { key: SITE_FOOTER_KEY, valueJson: data as object, updatedByUserId: actorUserId },
    update: { valueJson: data as object, updatedByUserId: actorUserId },
  });
  return { ok: true, data };
}

export function trustBadgesForRender(stored: TrustBadgesStored): TrustBadgeSlots {
  const enamad = sanitizeTrustBadgeHtml(stored.enamadHtml);
  const samandehi = stored.samandehiHtml.trim()
    ? sanitizeTrustBadgeHtml(stored.samandehiHtml)
    : { ok: true as const, html: '' };
  return {
    enamadHtml: enamad.ok ? enamad.html : '',
    samandehiHtml: samandehi.ok ? samandehi.html : '',
  };
}