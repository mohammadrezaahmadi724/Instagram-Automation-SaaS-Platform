import type { SiteHeaderContent } from '@directora/core';
import { z } from 'zod';

const navItemSchema = z.object({
  label: z.string().max(80),
  href: z.string().max(300),
  enabled: z.boolean(),
  showOnMobile: z.boolean(),
  sortOrder: z.number().int().min(0).max(99),
});

const loginCtaSchema = z.object({
  enabled: z.boolean(),
  showOnMobile: z.boolean(),
  showOnDesktop: z.boolean(),
  guestLabel: z.string().max(80),
  guestHref: z.string().max(300),
  authedLabel: z.string().max(80),
  authedHref: z.string().max(300),
});

const extraCtaSchema = z.object({
  label: z.string().max(80),
  href: z.string().max(300),
  enabled: z.boolean(),
  showOnMobile: z.boolean(),
  showOnDesktop: z.boolean(),
  sortOrder: z.number().int().min(0).max(99),
  style: z.enum(['primary', 'secondary']),
});

export const siteHeaderContentSchema = z.object({
  navItems: z.array(navItemSchema).max(16),
  loginCta: loginCtaSchema,
  extraCtas: z.array(extraCtaSchema).max(6).optional(),
});

export const siteHeaderEnvelopeSchema = z.object({
  draft: siteHeaderContentSchema.nullable().optional(),
  published: siteHeaderContentSchema.nullable().optional(),
});

export function parseSiteHeaderContent(value: unknown): SiteHeaderContent | null {
  const direct = siteHeaderContentSchema.safeParse(value);
  if (direct.success) {
    return {
      ...direct.data,
      extraCtas: direct.data.extraCtas ?? [],
    };
  }
  return null;
}