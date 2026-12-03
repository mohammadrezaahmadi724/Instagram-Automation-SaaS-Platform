import { createHash, randomBytes } from 'node:crypto';
import { getPrisma } from '@directora/db';
import {
  backupCodeMatches,
  buildOtpAuthUri,
  generateBackupCodes,
  generateTotpSecret,
  hashBackupCode,
  normalizeBackupCode,
  verifyTotpCode,
} from '@directora/core';
import { writeAudit } from '../admin/audit';
import { getRedis } from './redis';
import { authPepper, decryptTotpSecret, encryptTotpSecret } from './totp-crypto';
import type { AuthResult } from './service';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function totpIssuer() {
  return process.env.NEXT_PUBLIC_APP_NAME?.trim() || 'Directora';
}

async function rateLimited(key: string, limit: number, seconds: number) {
  const client = await getRedis().catch(() => null);
  if (!client) return false;
  const count = await client.incr(key);
  if (count === 1) await client.expire(key, seconds);
  return count > limit;
}

function pendingSecretKey(userId: string) {
  return `totp:pending:${userId}`;
}

function fail(status: number, error: string): AuthResult<never> {
  return { ok: false, status, error };
}

async function readUserSecret(userId: string): Promise<string | null> {
  const client = db();
  if (!client) return null;
  const user = await client.user.findUnique({
    where: { id: userId },
    select: { totpSecretEnc: true, totpSecretKeyId: true, totpEnabledAt: true },
  });
  if (!user?.totpSecretEnc || !user.totpSecretKeyId || !user.totpEnabledAt) return null;
  try {
    return decryptTotpSecret(user.totpSecretEnc, user.totpSecretKeyId);
  } catch {
    return null;
  }
}

export async function totpSetup(
  userId: string,
  accountLabel: string,
): Promise<AuthResult<{ secret: string; otpauthUri: string; qrSvg: string | null }>> {
  if (await rateLimited(`totp:setup:${userId}`, 10, 3600)) return fail(429, 'سقف درخواست پر شده است');
  const client = db();
  const redis = await getRedis().catch(() => null);
  if (!client || !redis) return fail(503, 'سرویس موقتاً در دسترس نیست');
  const user = await client.user.findUnique({ where: { id: userId } });
  if (!user) return fail(404, 'کاربر یافت نشد');
  if (user.totpEnabledAt) return fail(400, 'احراز دومرحله‌ای از قبل فعال است');
  const secret = generateTotpSecret();
  await redis.set(pendingSecretKey(userId), secret, 'EX', 900);
  const otpauthUri = buildOtpAuthUri({
    secret,
    account: accountLabel,
    issuer: totpIssuer(),
  });
  await writeAudit({
    actorUserId: userId,
    action: 'totp.setup.start',
    targetType: 'user',
    targetId: userId,
  });
  return { ok: true, data: { secret, otpauthUri, qrSvg: null } };
}

export async function totpConfirm(
  userId: string,
  sessionToken: string,
  code: string,
): Promise<AuthResult<{ backupCodes: string[] }>> {
  if (await rateLimited(`totp:confirm:${userId}`, 20, 3600)) return fail(429, 'سقف تلاش پر شده است');
  const client = db();
  const redis = await getRedis().catch(() => null);
  const pepper = authPepper();
  if (!client || !redis || !pepper) return fail(503, 'سرویس موقتاً در دسترس نیست');
  if (!/^\d{6}$/u.test(code.replace(/\D/gu, ''))) return fail(400, 'کد شش‌رقمی معتبر نیست');
  const pending = await redis.get(pendingSecretKey(userId));
  if (!pending) return fail(400, 'ابتدا راه‌اندازی را دوباره شروع کنید');
  if (!verifyTotpCode(pending, code)) return fail(400, 'کد احراز درست نیست');
  const encrypted = encryptTotpSecret(pending);
  const backupCodes = generateBackupCodes(10);
  const now = new Date();
  await client.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        totpSecretEnc: encrypted.ciphertext,
        totpSecretKeyId: encrypted.keyId,
        totpEnabledAt: now,
      },
    });
    await tx.userTotpBackupCode.deleteMany({ where: { userId } });
    for (const row of backupCodes) {
      await tx.userTotpBackupCode.create({
        data: { userId, codeHash: hashBackupCode(row, pepper) },
      });
    }
    await tx.session.updateMany({
      where: { tokenHash: hashToken(sessionToken), userId },
      data: { totpVerifiedAt: now },
    });
  });
  await redis.del(pendingSecretKey(userId));
  await writeAudit({
    actorUserId: userId,
    action: 'totp.enable',
    targetType: 'user',
    targetId: userId,
  });
  return { ok: true, data: { backupCodes } };
}

async function consumeBackupCode(userId: string, code: string): Promise<boolean> {
  const pepper = authPepper();
  const client = db();
  if (!pepper || !client) return false;
  const normalized = normalizeBackupCode(code);
  const rows = await client.userTotpBackupCode.findMany({
    where: { userId, usedAt: null },
  });
  const match = rows.find((row) => backupCodeMatches(row.codeHash, normalized, pepper));
  if (!match) return false;
  const updated = await client.userTotpBackupCode.updateMany({
    where: { id: match.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  return updated.count === 1;
}

export async function totpVerifySession(
  userId: string,
  sessionToken: string,
  code: string,
  meta?: { ip?: string },
): Promise<AuthResult<{ verified: true }>> {
  if (await rateLimited(`totp:verify:${userId}`, 30, 3600)) return fail(429, 'سقف تلاش پر شده است');
  const client = db();
  if (!client) return fail(503, 'سرویس موقتاً در دسترس نیست');
  const secret = await readUserSecret(userId);
  if (!secret) return fail(400, 'احراز دومرحله‌ای فعال نیست');
  const digits = code.replace(/\D/gu, '');
  let valid = /^\d{6}$/u.test(digits) && verifyTotpCode(secret, digits);
  if (!valid && code.trim()) valid = await consumeBackupCode(userId, code);
  if (!valid) return fail(400, 'کد احراز درست نیست');
  await client.session.updateMany({
    where: { tokenHash: hashToken(sessionToken), userId },
    data: { totpVerifiedAt: new Date() },
  });
  await writeAudit({
    actorUserId: userId,
    action: 'totp.verify.session',
    targetType: 'session',
    targetId: userId,
  });
  const user = await client.user.findUnique({
    where: { id: userId },
    select: { isSuperAdmin: true, phoneE164: true, email: true },
  });
  if (user?.isSuperAdmin) {
    try {
      const { tehranDateParts } = await import('../messaging/sms-vars');
      const parts = tehranDateParts(new Date());
      const ip = (meta?.ip ?? '—').slice(0, 25);
      if (user.phoneE164) {
        const { notifySms } = await import('../messaging/sms-notify');
        await notifySms({
          eventKey: 'security.admin_login',
          userId,
          vars: { date: parts.date, time: parts.time, ip },
          dedupeKey: `security.admin_login:${userId}:${parts.date}:${parts.time}`,
        });
      }
      if (user.email) {
        const { notifyEmail } = await import('../notifications/notify-email');
        await notifyEmail({
          eventKey: 'security.admin_login',
          userId,
          toEmail: user.email,
          vars: { dateFa: parts.date, timeFa: parts.time, ip },
          dedupeKey: `security.admin_login:email:${userId}:${parts.date}:${parts.time}`,
        });
      }
    } catch {
      /* sms optional */
    }
  }
  return { ok: true, data: { verified: true } };
}

export async function totpDisable(
  userId: string,
  sessionToken: string,
  code: string,
  options?: { allowAdminMandatory?: boolean },
): Promise<AuthResult<{ disabled: true }>> {
  if (await rateLimited(`totp:disable:${userId}`, 10, 3600)) return fail(429, 'سقف تلاش پر شده است');
  const client = db();
  if (!client) return fail(503, 'سرویس موقتاً در دسترس نیست');
  const user = await client.user.findUnique({ where: { id: userId } });
  if (!user?.totpEnabledAt) return fail(400, 'احراز دومرحله‌ای فعال نیست');
  if (user.isSuperAdmin && !options?.allowAdminMandatory) {
    return fail(403, 'برای مدیر پلتفرم غیرفعال‌سازی TOTP مجاز نیست');
  }
  const secret = await readUserSecret(userId);
  if (!secret) return fail(500, 'پیکربندی TOTP نامعتبر است');
  const digits = code.replace(/\D/gu, '');
  if (!/^\d{6}$/u.test(digits) || !verifyTotpCode(secret, digits)) {
    return fail(400, 'برای غیرفعال‌سازی کد معتبر لازم است');
  }
  await client.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { totpSecretEnc: null, totpSecretKeyId: null, totpEnabledAt: null },
    });
    await tx.userTotpBackupCode.deleteMany({ where: { userId } });
    await tx.session.updateMany({
      where: { tokenHash: hashToken(sessionToken), userId },
      data: { totpVerifiedAt: null },
    });
  });
  await writeAudit({
    actorUserId: userId,
    action: 'totp.disable',
    targetType: 'user',
    targetId: userId,
  });
  return { ok: true, data: { disabled: true } };
}

export async function totpStatus(userId: string) {
  const client = db();
  if (!client) return null;
  const user = await client.user.findUnique({
    where: { id: userId },
    select: { totpEnabledAt: true, isSuperAdmin: true },
  });
  if (!user) return null;
  const unusedBackup = await client.userTotpBackupCode.count({
    where: { userId, usedAt: null },
  });
  return {
    enabled: Boolean(user.totpEnabledAt),
    mandatory: user.isSuperAdmin,
    unusedBackupCodes: unusedBackup,
  };
}

export function newSetupToken() {
  return randomBytes(16).toString('base64url');
}