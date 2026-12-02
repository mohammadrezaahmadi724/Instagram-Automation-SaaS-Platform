import { homeSectionIds, type HomeCmsDocument, type HomeSectionId } from '@directora/core';
import { z } from 'zod';

const sectionIdEnum = z.enum(homeSectionIds as unknown as [HomeSectionId, ...HomeSectionId[]]);

const linkSchema = z.object({
  label: z.string().max(120).optional(),
  href: z.string().max(300).optional(),
  imageUrl: z.string().max(500).optional(),
});

const newsSchema = z.object({
  title: z.string().max(200).optional(),
  excerpt: z.string().max(400).optional(),
  href: z.string().max(300).optional(),
  date: z.string().max(40).optional(),
});

const footerLinkSchema = z.object({
  label: z.string().max(80),
  href: z.string().max(300),
});

const sectionOverrideSchema = z.object({
  enabled: z.boolean().optional(),
  title: z.string().max(200).optional(),
  subtitle: z.string().max(400).optional(),
  body: z.string().max(2000).optional(),
  bullets: z.array(z.string().max(300)).max(12).optional(),
  ctaLabel: z.string().max(80).optional(),
  ctaHref: z.string().max(200).optional(),
  imageAlt: z.string().max(120).optional(),
  mediaUrl: z.string().max(500).optional(),
  imageUrl: z.string().max(500).optional(),
});

export const homeCmsSchema = z.object({
  promo: z
    .object({
      text: z.string().max(300).optional(),
      href: z.string().max(300).optional(),
      imageUrl: z.string().max(500).optional(),
    })
    .optional(),
  brands: z.array(linkSchema).max(24).optional(),
  partners: z.array(linkSchema).max(24).optional(),
  news: z.array(newsSchema).max(12).optional(),
  footer: z
    .object({
      productLinks: z.array(footerLinkSchema).max(8).optional(),
      guideLinks: z.array(footerLinkSchema).max(8).optional(),
      legalLinks: z.array(footerLinkSchema).max(8).optional(),
      contact: z
        .object({
          phone: z.string().max(40).optional(),
          email: z.string().max(120).optional(),
          address: z.string().max(300).optional(),
        })
        .optional(),
      social: z
        .array(z.object({ network: z.string().max(40), href: z.string().max(300) }))
        .max(8)
        .optional(),
    })
    .optional(),
  floating: z
    .object({
      whatsappHref: z.string().max(300).optional(),
      phoneHref: z.string().max(120).optional(),
      showConsultCta: z.boolean().optional(),
    })
    .optional(),
  sections: z.record(sectionIdEnum, sectionOverrideSchema).optional(),
  sectionOrder: z.array(sectionIdEnum).max(homeSectionIds.length).optional(),
});

const homeCmsContentSchema = homeCmsSchema;

export const homeCmsEnvelopeSchema = z.object({
  draft: homeCmsContentSchema.nullable().optional(),
  published: homeCmsContentSchema.nullable().optional(),
});

export function parseHomeCms(value: unknown): HomeCmsDocument | null {
  const parsed = homeCmsSchema.safeParse(value);
  if (!parsed.success) return null;
  return parsed.data as HomeCmsDocument;
}