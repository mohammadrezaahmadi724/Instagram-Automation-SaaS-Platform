import type { PrismaClient } from './client.ts';

const SUPPORT_NAV = {
  label: 'حمایت',
  href: '/support-us',
  enabled: true,
  showOnMobile: true,
  sortOrder: 99,
};

function asEnvelope(value: unknown): { published?: unknown; draft?: unknown } | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if ('published' in row || 'draft' in row) return row;
  return { published: value, draft: value };
}

function appendSupportNav(content: unknown): unknown {
  if (!content || typeof content !== 'object') return content;
  const doc = content as { navItems?: unknown[] };
  const navItems = Array.isArray(doc.navItems) ? [...doc.navItems] : [];
  if (navItems.some((item) => item && typeof item === 'object' && (item as { href?: string }).href === '/support-us')) {
    return content;
  }
  return { ...doc, navItems: [...navItems, SUPPORT_NAV] };
}

/** Idempotent: add /support-us to published (and draft) site.header CMS. */
export async function backfillSiteHeaderSupportLink(prisma: PrismaClient) {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'site.header' } });
  if (!row?.valueJson) return;
  const envelope = asEnvelope(row.valueJson);
  if (!envelope) return;
  const published = appendSupportNav(envelope.published);
  const draft = appendSupportNav(envelope.draft ?? envelope.published);
  const next = { published, draft };
  await prisma.systemSetting.update({
    where: { key: 'site.header' },
    data: { valueJson: next as object },
  });
}