import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { DEFAULT_SITE_HEADER } from '../src/marketing/header-defaults';
import {
  publishSiteHeader,
  readSiteHeaderEnvelope,
  saveSiteHeaderDraft,
  SITE_HEADER_SETTING_KEY,
} from '../src/marketing/header-service';

beforeAll(() => {
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
    throw new Error('DATABASE_URL and REDIS_URL are required');
  }
});

test('site.header draft publish envelope', async () => {
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const admin = await db.user.findFirstOrThrow({ where: { isSuperAdmin: true, isActive: true } });
  const url = process.env.DATABASE_URL ?? '';

  const draft = {
    ...DEFAULT_SITE_HEADER,
    navItems: [
      {
        label: 'تست ادغام 08b',
        href: '/#features',
        enabled: true,
        showOnMobile: true,
        sortOrder: 0,
      },
    ],
  };

  const saved = await saveSiteHeaderDraft(url, admin.id, draft);
  expect(saved.ok).toBe(true);

  const envelope = await readSiteHeaderEnvelope(url);
  expect(envelope.draft?.navItems[0]?.label).toBe('تست ادغام 08b');
  expect(envelope.published?.navItems[0]?.label).not.toBe('تست ادغام 08b');

  const published = await publishSiteHeader(url, admin.id);
  expect(published.ok).toBe(true);

  const after = await readSiteHeaderEnvelope(url);
  expect(after.published?.navItems[0]?.label).toBe('تست ادغام 08b');

  await db.systemSetting.upsert({
    where: { key: SITE_HEADER_SETTING_KEY },
    update: {
      valueJson: { published: DEFAULT_SITE_HEADER, draft: DEFAULT_SITE_HEADER },
      updatedByUserId: admin.id,
    },
    create: {
      key: SITE_HEADER_SETTING_KEY,
      valueJson: { published: DEFAULT_SITE_HEADER, draft: DEFAULT_SITE_HEADER },
      updatedByUserId: admin.id,
    },
  });
});