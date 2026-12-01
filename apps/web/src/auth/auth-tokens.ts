import { createHash, randomBytes } from 'node:crypto';
import { getPrisma } from '@directora/db';
type AuthTokenPurpose = 'EMAIL_VERIFY' | 'PASSWORD_RESET' | 'EMAIL_OTP' | 'MAGIC_LINK';

function prisma() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function pepper(): string | null {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 16) return null;
  return value;
}

export function hashAuthToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function newAuthTokenValue() {
  return randomBytes(32).toString('base64url');
}

export async function issueAuthToken(input: {
  email: string;
  purpose: AuthTokenPurpose;
  userId?: string | null;
  ttlMs: number;
}) {
  const db = prisma();
  const secret = pepper();
  if (!db || !secret) return null;
  const token = newAuthTokenValue();
  const expiresAt = new Date(Date.now() + input.ttlMs);
  await db.authToken.create({
    data: {
      email: input.email,
      purpose: input.purpose,
      userId: input.userId ?? null,
      tokenHash: hashAuthToken(token),
      expiresAt,
    },
  });
  return { token, expiresAt };
}

export async function consumeAuthToken(
  purpose: AuthTokenPurpose,
  token: string,
): Promise<{ ok: true; email: string; userId: string | null } | { ok: false; error: string }> {
  const db = prisma();
  if (!db || !token) return { ok: false, error: 'لینک نامعتبر است' };
  const row = await db.authToken.findUnique({ where: { tokenHash: hashAuthToken(token) } });
  if (!row || row.purpose !== purpose) return { ok: false, error: 'لینک نامعتبر است' };
  if (row.consumedAt) return { ok: false, error: 'این لینک قبلاً استفاده شده است' };
  if (row.expiresAt.getTime() <= Date.now()) return { ok: false, error: 'لینک منقضی شده است' };
  const consumed = await db.authToken.updateMany({
    where: { id: row.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (consumed.count !== 1) return { ok: false, error: 'این لینک قبلاً استفاده شده است' };
  return { ok: true, email: row.email, userId: row.userId };
}