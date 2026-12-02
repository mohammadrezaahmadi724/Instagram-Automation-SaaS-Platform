import type { PrismaClient } from './client.ts';

export const SITE_HEADER_SUPPORT_NAV = {
  label: 'حمایت از سازنده',
  href: '/support-us',
  enabled: true,
  showOnMobile: true,
  sortOrder: 99,
} as const;

function asEnvelope(value: unknown): { published?: unknown; draft?: unknown } | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if ('published' in row || 'draft' in row) return row;
  return { published: value, draft: value };
}

function isValidSupportNav(item: unknown) {
  if (!item || typeof item !== 'object') return false;
  const row = item as { href?: string; label?: string; enabled?: boolean };
  return row.href === '/support-us' && Boolean(row.label?.trim()) && row.enabled !== false;
}

function patchNavItems(navItems: unknown[]): { next: unknown[]; changed: boolean } {
  const list = Array.isArray(navItems) ? [...navItems] : [];
  const index = list.findIndex(
    (item) => item && typeof item === 'object' && (item as { href?: string }).href === '/support-us',
  );
  if (index === -1) {
    return { next: [...list, { ...SITE_HEADER_SUPPORT_NAV }], changed: true };
  }
  const current = list[index];
  if (isValidSupportNav(current)) {
    const label = (current as { label?: string }).label?.trim();
    if (label === SITE_HEADER_SUPPORT_NAV.label) return { next: list, changed: false };
  }
  const sortOrder =
    current && typeof current === 'object' && typeof (current as { sortOrder?: number }).sortOrder === 'number'
      ? (current as { sortOrder: number }).sortOrder
      : SITE_HEADER_SUPPORT_NAV.sortOrder;
  const next = [...list];
  next[index] = { ...SITE_HEADER_SUPPORT_NAV, sortOrder };
  return { next, changed: true };
}

function patchHeaderDoc(content: unknown): { next: unknown; changed: boolean } {
  if (!content || typeof content !== 'object') return { next: content, changed: false };
  const doc = content as { navItems?: unknown[] };
  const patched = patchNavItems(doc.navItems ?? []);
  if (!patched.changed) return { next: content, changed: false };
  return { next: { ...doc, navItems: patched.next }, changed: true };
}

/** Idempotent: ensure /support-us nav in published and draft site.header CMS. */
export async function backfillSiteHeaderSupportLink(prisma: PrismaClient): Promise<boolean> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'site.header' } });
  if (!row?.valueJson) return false;
  const envelope = asEnvelope(row.valueJson);
  if (!envelope) return false;
  const publishedPatch = patchHeaderDoc(envelope.published);
  const draftSource = envelope.draft ?? envelope.published;
  const draftPatch = patchHeaderDoc(draftSource);
  if (!publishedPatch.changed && !draftPatch.changed) return false;
  const next = {
    published: publishedPatch.changed ? publishedPatch.next : envelope.published,
    draft: draftPatch.changed ? draftPatch.next : envelope.draft,
  };
  await prisma.systemSetting.update({
    where: { key: 'site.header' },
    data: { valueJson: next as object },
  });
  return true;
}