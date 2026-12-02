import { mergeHomeSections, type HomeCmsDocument, type HomeSectionView } from '@directora/core';
import { getPrisma } from '@directora/db';
import { HOME_SECTION_DEFAULTS } from './home-defaults';
import { homeCmsSchema, parseHomeCms } from './home-cms-schema';

export const SITE_HOME_SETTING_KEY = 'site.home';

export async function loadHomeSections(databaseUrl: string | undefined): Promise<HomeSectionView[]> {
  let cms: HomeCmsDocument | null = null;
  if (databaseUrl) {
    try {
      const row = await getPrisma(databaseUrl).systemSetting.findUnique({
        where: { key: SITE_HOME_SETTING_KEY },
      });
      if (row?.valueJson) cms = parseHomeCms(row.valueJson);
    } catch (error) {
      console.error('home: cms load failed', error instanceof Error ? error.message : error);
    }
  }
  return mergeHomeSections(HOME_SECTION_DEFAULTS, cms);
}

export async function readHomeCms(databaseUrl: string | undefined): Promise<HomeCmsDocument | null> {
  if (!databaseUrl) return null;
  const row = await getPrisma(databaseUrl).systemSetting.findUnique({
    where: { key: SITE_HOME_SETTING_KEY },
  });
  if (!row?.valueJson) return null;
  return parseHomeCms(row.valueJson);
}

export async function saveHomeCms(
  databaseUrl: string,
  actorUserId: string,
  body: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = homeCmsSchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: 'ساختار CMS نامعتبر است' };
  const client = getPrisma(databaseUrl);
  await client.systemSetting.upsert({
    where: { key: SITE_HOME_SETTING_KEY },
    create: {
      key: SITE_HOME_SETTING_KEY,
      valueJson: parsed.data as object,
      updatedByUserId: actorUserId,
    },
    update: {
      valueJson: parsed.data as object,
      updatedByUserId: actorUserId,
    },
  });
  return { ok: true };
}