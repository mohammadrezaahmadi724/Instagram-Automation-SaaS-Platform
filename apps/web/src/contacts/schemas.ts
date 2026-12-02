import { z } from 'zod';
import { normalizeIranMobile } from '../auth/phone';

export const contactCreateSchema = z.object({
  displayName: z.string().trim().max(120).optional(),
  instagramUsername: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-zA-Z0-9._]*$/, 'یوزرنیم اینستاگرام نامعتبر است')
    .optional(),
  phone: z.string().trim().max(20).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  notes: z.string().max(4000).optional(),
  source: z.enum(['MANUAL', 'DM', 'FORM']).default('MANUAL'),
});

export const contactPatchSchema = contactCreateSchema.partial();

export const contactQuerySchema = z.object({
  q: z.string().trim().max(80).default(''),
  tag: z.string().trim().max(40).optional(),
  hasPhone: z.enum(['1', '0']).optional(),
  source: z.enum(['MANUAL', 'DM', 'FORM']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export function parsePhone(input?: string) {
  if (!input?.trim()) return null;
  try {
    return normalizeIranMobile(input);
  } catch {
    return null;
  }
}

export const iceBreakerSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(80),
      }),
    )
    .max(4),
});