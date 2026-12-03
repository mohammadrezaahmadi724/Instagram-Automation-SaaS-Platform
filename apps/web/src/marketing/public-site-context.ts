import type { SiteBusinessInfo, SiteFooterContent, TrustBadgeSlots } from '@directora/core';
import {
  readSiteBusiness,
  readSiteFooter,
  readTrustBadges,
  trustBadgesForRender,
} from './site-settings-service';

export type PublicSiteContext = {
  business: SiteBusinessInfo;
  footer: SiteFooterContent;
  trust: TrustBadgeSlots;
};

export async function loadPublicSiteContext(databaseUrl: string | undefined): Promise<PublicSiteContext> {
  const [business, footer, trustStored] = await Promise.all([
    readSiteBusiness(databaseUrl),
    readSiteFooter(databaseUrl),
    readTrustBadges(databaseUrl),
  ]);
  return {
    business,
    footer,
    trust: trustBadgesForRender(trustStored),
  };
}