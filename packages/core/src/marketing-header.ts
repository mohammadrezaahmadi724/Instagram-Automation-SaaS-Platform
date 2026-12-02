export type SiteHeaderNavItem = {
  label: string;
  href: string;
  enabled: boolean;
  showOnMobile: boolean;
  sortOrder: number;
};

export type SiteHeaderLoginCta = {
  enabled: boolean;
  showOnMobile: boolean;
  showOnDesktop: boolean;
  guestLabel: string;
  guestHref: string;
  authedLabel: string;
  authedHref: string;
};

export type SiteHeaderExtraCta = {
  label: string;
  href: string;
  enabled: boolean;
  showOnMobile: boolean;
  showOnDesktop: boolean;
  sortOrder: number;
  style: 'primary' | 'secondary';
};

export type SiteHeaderContent = {
  navItems: SiteHeaderNavItem[];
  loginCta: SiteHeaderLoginCta;
  extraCtas: SiteHeaderExtraCta[];
};

export type ResolvedHeaderNavLink = { href: string; label: string };

function sortByOrder<T extends { sortOrder: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder || 0);
}

export function resolveHeaderNavItems(
  content: SiteHeaderContent | null | undefined,
  options: { mobile: boolean },
): ResolvedHeaderNavLink[] {
  const items = content?.navItems ?? [];
  return sortByOrder(items)
    .filter((item) => item.enabled && item.label.trim() && item.href.trim())
    .filter((item) => (options.mobile ? item.showOnMobile : true))
    .map((item) => ({ href: item.href.trim(), label: item.label.trim() }));
}

export function resolveLoginCta(
  content: SiteHeaderContent | null | undefined,
  loggedIn: boolean,
  options: { mobile: boolean },
): { href: string; label: string } | null {
  const cta = content?.loginCta;
  if (!cta?.enabled) return null;
  if (options.mobile && !cta.showOnMobile) return null;
  if (!options.mobile && !cta.showOnDesktop) return null;
  if (loggedIn) {
    return { href: cta.authedHref.trim() || '/app', label: cta.authedLabel.trim() || 'پنل' };
  }
  return { href: cta.guestHref.trim() || '/login', label: cta.guestLabel.trim() || 'ورود' };
}

export function resolveExtraCtas(
  content: SiteHeaderContent | null | undefined,
  options: { mobile: boolean },
): SiteHeaderExtraCta[] {
  const items = content?.extraCtas ?? [];
  return sortByOrder(items).filter(
    (item) =>
      item.enabled &&
      item.label.trim() &&
      item.href.trim() &&
      (options.mobile ? item.showOnMobile : item.showOnDesktop),
  );
}