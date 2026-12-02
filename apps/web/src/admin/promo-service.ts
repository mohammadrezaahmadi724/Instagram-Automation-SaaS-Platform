import { getPrisma } from '@directora/db';
import { z } from 'zod';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

const createSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/),
  percentOff: z.coerce.number().int().min(1).max(100),
  maxRedemptions: z.coerce.number().int().min(1).max(1_000_000).optional(),
  expiresAt: z.string().datetime().optional(),
});

export async function listPromoCodes() {
  const client = db();
  if (!client) return null;
  const rows = await client.billingPromoCode.findMany({ orderBy: { createdAt: 'desc' } });
  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    percentOff: row.percentOff,
    maxRedemptions: row.maxRedemptions,
    redemptionCount: row.redemptionCount,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function createPromoCode(body: unknown) {
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'داده در دسترس نیست' };
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return { ok: false as const, status: 400, error: 'کد تخفیف معتبر نیست' };
  const code = parsed.data.code.toUpperCase();
  try {
    const row = await client.billingPromoCode.create({
      data: {
        code,
        percentOff: parsed.data.percentOff,
        maxRedemptions: parsed.data.maxRedemptions ?? null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        isActive: true,
      },
    });
    return { ok: true as const, data: { id: row.id, code: row.code } };
  } catch {
    return { ok: false as const, status: 409, error: 'این کد قبلاً ثبت شده است' };
  }
}

export async function setPromoActive(id: string, isActive: boolean) {
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'داده در دسترس نیست' };
  const updated = await client.billingPromoCode.updateMany({ where: { id }, data: { isActive } });
  if (updated.count !== 1) return { ok: false as const, status: 404, error: 'کد پیدا نشد' };
  return { ok: true as const };
}