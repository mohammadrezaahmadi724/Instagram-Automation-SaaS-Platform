import { homeSectionIds, type HomeCmsDocument, type HomeSectionId } from '@directora/core';
import { z } from 'zod';

const sectionIdEnum = z.enum(homeSectionIds as unknown as [HomeSectionId, ...HomeSectionId[]]);

const sectionOverrideSchema = z.object({
  enabled: z.boolean().optional(),
  title: z.string().max(200).optional(),
  subtitle: z.string().max(400).optional(),
  body: z.string().max(2000).optional(),
  bullets: z.array(z.string().max(300)).max(8).optional(),
  ctaLabel: z.string().max(80).optional(),
  ctaHref: z.string().max(200).optional(),
  imageAlt: z.string().max(120).optional(),
});

export const homeCmsSchema = z.object({
  sections: z.record(sectionIdEnum, sectionOverrideSchema).optional(),
});

export function parseHomeCms(value: unknown): HomeCmsDocument | null {
  const parsed = homeCmsSchema.safeParse(value);
  if (!parsed.success) return null;
  const sections = parsed.data.sections ?? {};
  return { sections } as HomeCmsDocument;
}