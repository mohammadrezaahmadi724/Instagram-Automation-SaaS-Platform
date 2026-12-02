import type { SiteHeaderContent } from '@directora/core';
import { HOME_PUBLIC_NAV_LINKS } from './home-nav-links';

export const DEFAULT_SITE_HEADER: SiteHeaderContent = {
  navItems: HOME_PUBLIC_NAV_LINKS.map((link, index) => ({
    label: link.label,
    href: link.href,
    enabled: true,
    showOnMobile: true,
    sortOrder: index,
  })),
  loginCta: {
    enabled: true,
    showOnMobile: true,
    showOnDesktop: true,
    guestLabel: 'ورود / شروع رایگان',
    guestHref: '/login',
    authedLabel: 'ورود به پنل',
    authedHref: '/app',
  },
  extraCtas: [],
};

const DEFAULT_SUPPORT_NAV = {
  label: 'حمایت از سازنده',
  href: '/support-us',
  enabled: true,
  showOnMobile: true,
  sortOrder: 99,
};

function ensureSupportNavItem(navItems: SiteHeaderContent['navItems']): SiteHeaderContent['navItems'] {
  const list = navItems.length ? [...navItems] : [...DEFAULT_SITE_HEADER.navItems];
  const index = list.findIndex((item) => item.href === '/support-us');
  if (index === -1) return [...list, DEFAULT_SUPPORT_NAV];
  const current = list[index];
  if (!current) return [...list, DEFAULT_SUPPORT_NAV];
  if (!current.label?.trim() || !current.enabled) {
    const next = [...list];
    next[index] = { ...DEFAULT_SUPPORT_NAV, sortOrder: current.sortOrder ?? DEFAULT_SUPPORT_NAV.sortOrder };
    return next;
  }
  if (current.label.trim() !== DEFAULT_SUPPORT_NAV.label) {
    const next = [...list];
    next[index] = {
      ...current,
      label: DEFAULT_SUPPORT_NAV.label,
      href: current.href || DEFAULT_SUPPORT_NAV.href,
      enabled: true,
      showOnMobile: true,
    };
    return next;
  }
  return list;
}

export function mergeSiteHeader(content: SiteHeaderContent | null | undefined): SiteHeaderContent {
  if (!content) {
    return {
      ...DEFAULT_SITE_HEADER,
      navItems: [...DEFAULT_SITE_HEADER.navItems, DEFAULT_SUPPORT_NAV],
    };
  }
  const baseItems = content.navItems?.length ? content.navItems : DEFAULT_SITE_HEADER.navItems;
  return {
    navItems: ensureSupportNavItem(baseItems),
    loginCta: { ...DEFAULT_SITE_HEADER.loginCta, ...content.loginCta },
    extraCtas: content.extraCtas ?? [],
  };
}