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

export function mergeSiteHeader(content: SiteHeaderContent | null | undefined): SiteHeaderContent {
  if (!content) return DEFAULT_SITE_HEADER;
  return {
    navItems: content.navItems?.length ? content.navItems : DEFAULT_SITE_HEADER.navItems,
    loginCta: { ...DEFAULT_SITE_HEADER.loginCta, ...content.loginCta },
    extraCtas: content.extraCtas ?? [],
  };
}