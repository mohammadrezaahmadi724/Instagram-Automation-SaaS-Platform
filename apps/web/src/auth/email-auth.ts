import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  dummyPasswordDigest,
  PasswordBlocklistUnavailableError,
  passwordPolicyError,
} from '@directora/core/password-policy';
import { getPrisma } from '@directora/db';
import { normalizeEmail } from './email-normalize';
import { emailAuthReady, readAuthMethods } from './auth-methods';
import { rememberEmailTestLink } from './email-console';
import { hashPassword, needsPasswordRehash, verifyPassword } from './password';
import { getRedis } from './redis';
import { bootstrapUserWorkspace, createSessionRow } from './session-create';
import { issueAuthToken } from './auth-tokens';
import type { AuthResult } from './service';

const loginFailMessage = 'ایمیل یا رمز عبور درست نیست';
const signupBlockedMessage = 'ثبت‌نام با این اطلاعات ممکن نیست';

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

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

const passwordPolicyUnavailableMessage =
  'بررسی امنیت رمز عبور روی سرور پیکربندی نشده است؛ لطفاً با پشتیبانی تماس بگیرید.';

function validatePasswordPolicy(
  password: string,
  context?: { email?: string; phoneE164?: string },
): string | null | AuthResult<never> {
  try {
    return passwordPolicyError(password, context);
  } catch (error) {
    if (error instanceof PasswordBlocklistUnavailableError) {
      console.error('[auth] password blocklist missing', { path: error.path });
      return fail(503, passwordPolicyUnavailableMessage);
    }
    throw error;
  }
}

function ttlDays() {
  const parsed = Number(process.env.SESSION_TTL_DAYS ?? '30');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
}

function fail(status: number, error: string): AuthResult<never> {
  return { ok: false, status, error };
}

async function limited(key: string, limit: number, seconds: number) {
  const client = await getRedis();
  if (!client) return true;
  const count = await client.incr(key);
  if (count === 1) await client.expire(key, seconds);
  return count > limit;
}

function appUrl() {
  return (process.env.APP_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
}

async function constantTimeFail(pepperValue: string) {
  const digest = dummyPasswordDigest(pepperValue);
  timingSafeEqual(Buffer.from(digest), Buffer.from(digest));
  await new Promise((resolve) => setTimeout(resolve, 120));
}

export async function loginWithPassword(
  rawEmail: string,
  password: string,
  meta: { ip?: string; userAgent?: string },
): Promise<AuthResult<{ token: string; maxAge: number }>> {
  const email = normalizeEmail(rawEmail);
  if (!email || !password) return fail(400, loginFailMessage);
  const methods = await readAuthMethods();
  if (!methods.emailPassword.enabled) return fail(403, 'این روش ورود غیرفعال است');
  const secret = pepper();
  const db = prisma();
  if (!secret || !db) return fail(500, 'ورود موقتاً در دسترس نیست');
  const ip = meta.ip ?? 'local';
  if (ip !== 'local' && (await limited(`auth:login:ip:${ip}`, 20, 3600))) {
    return fail(429, loginFailMessage);
  }
  const user = await db.user.findFirst({ where: { email } });
  if (!user || !user.passwordHash) {
    await constantTimeFail(secret);
    return fail(401, loginFailMessage);
  }
  if (!user.isActive) return fail(403, 'حساب شما تعلیق شده است');
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    return fail(429, 'حساب موقتاً قفل شده است. کمی بعد دوباره تلاش کنید');
  }
  if (
    methods.emailPassword.requireEmailVerification &&
    !user.emailVerifiedAt
  ) {
    await constantTimeFail(secret);
    return fail(401, loginFailMessage);
  }
  const valid = await verifyPassword(user.passwordHash, password).catch(() => false);
  if (!valid) {
    const failed = user.failedLoginCount + 1;
    const lockedUntil =
      failed >= 5 ? new Date(Date.now() + 15 * 60 * 1000 + (failed - 5) * 60 * 1000) : null;
    await db.user.update({
      where: { id: user.id },
      data: { failedLoginCount: failed, lockedUntil },
    });
    await constantTimeFail(secret);
    return fail(401, loginFailMessage);
  }
  if (needsPasswordRehash(user.passwordHash)) {
    const passwordHash = await hashPassword(password);
    await db.user.update({ where: { id: user.id }, data: { passwordHash } });
  }
  const token = randomBytes(32).toString('base64url');
  const maxAge = ttlDays() * 24 * 60 * 60;
  const workspaceId = await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });
    const ws = await bootstrapUserWorkspace(tx, user.id);
    await createSessionRow(tx, {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + maxAge * 1000),
      workspaceId: ws,
      authMethod: 'EMAIL_PASSWORD',
      ipHash: meta.ip ? hashToken(meta.ip) : null,
      userAgent: meta.userAgent ?? null,
    });
    return ws;
  });
  void workspaceId;
  return { ok: true, data: { token, maxAge } };
}

export async function signupWithEmail(input: {
  displayName: string;
  email: string;
  password: string;
  marketingOptIn: boolean;
  onboardingOptIn: boolean;
}): Promise<AuthResult<{ pendingVerification: boolean }>> {
  const email = normalizeEmail(input.email);
  if (!email) return fail(400, 'ایمیل معتبر نیست');
  const policy = validatePasswordPolicy(input.password, { email });
  if (policy && typeof policy === 'object') return policy;
  if (policy) return fail(400, policy);
  const methods = await readAuthMethods();
  if (!methods.emailPassword.enabled || !methods.emailPassword.signupEnabled) {
    return fail(403, 'ثبت‌نام با ایمیل غیرفعال است');
  }
  if (!emailAuthReady()) {
    return fail(503, 'ارسال ایمیل هنوز راه‌اندازی نشده است');
  }
  const db = prisma();
  if (!db) return fail(500, 'ثبت‌نام موقتاً در دسترس نیست');
  const existing = await db.user.findFirst({ where: { email } });
  if (existing) return fail(400, signupBlockedMessage);
  const passwordHash = await hashPassword(input.password);
  const name = input.displayName.trim();
  if (name.length < 2 || name.length > 80) return fail(400, 'نام نمایشی معتبر نیست');
  let user;
  try {
    user = await db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          emailVerifiedAt: methods.emailPassword.requireEmailVerification ? null : new Date(),
          passwordHash,
          passwordUpdatedAt: new Date(),
          displayName: name,
        },
      });
      await bootstrapUserWorkspace(tx, created.id);
      return created;
    });
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
    if (code === 'P2002') return fail(400, signupBlockedMessage);
    throw error;
  }
  if (methods.emailPassword.requireEmailVerification) {
    const issued = await issueAuthToken({
      email,
      purpose: 'EMAIL_VERIFY',
      userId: user.id,
      ttlMs: 24 * 60 * 60 * 1000,
    });
    if (!issued) return fail(503, 'ثبت‌نام ممکن نشد');
    const link = `${appUrl()}/verify-email?token=${encodeURIComponent(issued.token)}`;
    await rememberEmailTestLink(email, link);
    const { emitNotification } = await import('../notifications/emit-notification');
    await emitNotification({
      eventKey: 'auth.verify_email',
      toEmail: email,
      userId: user.id,
      vars: { displayName: name, actionUrl: link },
      dedupeKey: `auth.verify_email:${hashToken(issued.token)}`,
    });
  }
  const { recordConsent } = await import('../marketing/consent-service');
  await recordConsent({
    userId: user.id,
    email,
    channel: 'EMAIL',
    purpose: 'ONBOARDING',
    granted: input.onboardingOptIn,
    source: 'SIGNUP',
    ip: 'local',
  });
  await recordConsent({
    userId: user.id,
    email,
    channel: 'EMAIL',
    purpose: 'MARKETING',
    granted: input.marketingOptIn,
    source: 'SIGNUP',
    ip: 'local',
  });
  return { ok: true, data: { pendingVerification: methods.emailPassword.requireEmailVerification } };
}

export async function requestPasswordReset(rawEmail: string, ip: string) {
  const email = normalizeEmail(rawEmail);
  if (!email) return fail(400, 'اگر این ایمیل ثبت شده باشد، لینک ارسال می‌شود');
  if (!emailAuthReady()) return { ok: true as const, data: { sent: true as const } };
  if (ip !== 'local' && (await limited(`auth:reset:ip:${ip}`, 10, 3600))) {
    return { ok: true as const, data: { sent: true as const } };
  }
  if (await limited(`auth:reset:email:${email}`, 3, 3600)) {
    return { ok: true as const, data: { sent: true as const } };
  }
  const db = prisma();
  if (!db) return fail(503, 'درخواست ممکن نشد');
  const user = await db.user.findFirst({ where: { email } });
  if (!user?.passwordHash) return { ok: true as const, data: { sent: true as const } };
  const issued = await issueAuthToken({
    email,
    purpose: 'PASSWORD_RESET',
    userId: user.id,
    ttlMs: 30 * 60 * 1000,
  });
  if (issued) {
    const link = `${appUrl()}/reset-password?token=${encodeURIComponent(issued.token)}`;
    await rememberEmailTestLink(email, link);
    const { emitNotification } = await import('../notifications/emit-notification');
    await emitNotification({
      eventKey: 'auth.password_reset',
      toEmail: email,
      userId: user.id,
      vars: {
        displayName: user.displayName?.trim() || email,
        actionUrl: link,
      },
      dedupeKey: `auth.password_reset:${hashToken(issued.token)}`,
    });
  }
  return { ok: true as const, data: { sent: true as const } };
}

export async function resetPasswordWithToken(token: string, password: string) {
  const { consumeAuthToken } = await import('./auth-tokens');
  const consumed = await consumeAuthToken('PASSWORD_RESET', token);
  if (!consumed.ok) return fail(400, consumed.error);
  const policy = validatePasswordPolicy(password, { email: consumed.email });
  if (policy && typeof policy === 'object') return policy;
  if (policy) return fail(400, policy);
  const db = prisma();
  if (!db) return fail(500, 'تغییر رمز ممکن نشد');
  const user = await db.user.findFirst({ where: { email: consumed.email } });
  if (!user) return fail(400, 'لینک نامعتبر است');
  const passwordHash = await hashPassword(password);
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash, passwordUpdatedAt: new Date(), failedLoginCount: 0, lockedUntil: null },
    });
    await tx.session.deleteMany({ where: { userId: user.id } });
  });
  try {
    const { tehranDateParts } = await import('../messaging/sms-vars');
    const parts = tehranDateParts(new Date());
    if (user.phoneE164) {
      const { notifySms } = await import('../messaging/sms-notify');
      await notifySms({
        eventKey: 'security.password_changed',
        userId: user.id,
        vars: { date: parts.date, time: parts.time },
        dedupeKey: `security.password_changed:${user.id}:${Date.now()}`,
      });
    }
    if (user.email) {
      const { notifyEmail } = await import('../notifications/notify-email');
      await notifyEmail({
        eventKey: 'security.password_changed',
        userId: user.id,
        vars: { dateFa: parts.date, timeFa: parts.time },
        dedupeKey: `security.password_changed:email:${user.id}:${parts.date}:${parts.time}`,
      });
    }
  } catch {
    /* notify optional */
  }
  return { ok: true as const, data: { changed: true as const } };
}

export async function verifyEmailWithToken(token: string) {
  const { consumeAuthToken } = await import('./auth-tokens');
  const consumed = await consumeAuthToken('EMAIL_VERIFY', token);
  if (!consumed.ok) return fail(400, consumed.error);
  const db = prisma();
  if (!db) return fail(500, 'تأیید ممکن نشد');
  const user = await db.user.findFirst({ where: { email: consumed.email } });
  if (!user) return fail(400, 'لینک نامعتبر است');
  if (!user.emailVerifiedAt) {
    await db.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date(), pendingEmail: null },
    });
  }
  return { ok: true as const, data: { verified: true as const } };
}