import { getPrisma } from '@directora/db';
import {
  defaultAuthMethodsSetting,
  type AuthMethodsSetting,
} from '@directora/core';
import { nonProductionRuntime } from './runtime-env';
import { testHelperEnabled } from './sms';

let cached: { at: number; value: AuthMethodsSetting } | null = null;

function prisma() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export function parseAuthMethods(value: unknown): AuthMethodsSetting {
  const base = defaultAuthMethodsSetting();
  if (!value || typeof value !== 'object') return base;
  const row = value as Record<string, unknown>;
  return {
    phoneOtp: {
      enabled:
        typeof (row.phoneOtp as { enabled?: boolean })?.enabled === 'boolean'
          ? (row.phoneOtp as { enabled: boolean }).enabled
          : base.phoneOtp.enabled,
    },
    emailPassword: {
      enabled:
        typeof (row.emailPassword as { enabled?: boolean })?.enabled === 'boolean'
          ? (row.emailPassword as { enabled: boolean }).enabled
          : base.emailPassword.enabled,
      signupEnabled:
        typeof (row.emailPassword as { signupEnabled?: boolean })?.signupEnabled === 'boolean'
          ? (row.emailPassword as { signupEnabled: boolean }).signupEnabled
          : base.emailPassword.signupEnabled,
      requireEmailVerification:
        typeof (row.emailPassword as { requireEmailVerification?: boolean })?.requireEmailVerification ===
        'boolean'
          ? (row.emailPassword as { requireEmailVerification: boolean }).requireEmailVerification
          : base.emailPassword.requireEmailVerification,
    },
    emailOtp: {
      enabled:
        typeof (row.emailOtp as { enabled?: boolean })?.enabled === 'boolean'
          ? (row.emailOtp as { enabled: boolean }).enabled
          : base.emailOtp.enabled,
    },
    magicLink: {
      enabled:
        typeof (row.magicLink as { enabled?: boolean })?.enabled === 'boolean'
          ? (row.magicLink as { enabled: boolean }).enabled
          : base.magicLink.enabled,
    },
    googleOAuth: {
      enabled:
        typeof (row.googleOAuth as { enabled?: boolean })?.enabled === 'boolean'
          ? (row.googleOAuth as { enabled: boolean }).enabled
          : base.googleOAuth.enabled,
    },
  };
}

export async function readAuthMethods(): Promise<AuthMethodsSetting> {
  const now = Date.now();
  if (cached && now - cached.at < 15_000) return cached.value;
  const db = prisma();
  if (!db) {
    const fallback = defaultAuthMethodsSetting();
    cached = { at: now, value: fallback };
    return fallback;
  }
  try {
    const row = await db.systemSetting.findUnique({ where: { key: 'auth.methods' } });
    const value = parseAuthMethods(row?.valueJson);
    cached = { at: now, value };
    return value;
  } catch {
    const fallback = defaultAuthMethodsSetting();
    cached = { at: now, value: { ...fallback, phoneOtp: { enabled: true } } };
    return cached.value;
  }
}

export function invalidateAuthMethodsCache() {
  cached = null;
}

let smsReadyCache: { at: number; value: boolean } | null = null;

export function smsAuthReady() {
  if (nonProductionRuntime()) return true;
  const provider = process.env.SMS_PROVIDER?.trim();
  if (provider && provider !== 'console') return true;
  if (smsReadyCache && Date.now() - smsReadyCache.at < 30_000) return smsReadyCache.value;
  return false;
}

export async function refreshSmsAuthReady() {
  const { hasActiveSmsProvider } = await import('../messaging/sms-runtime');
  const value = (await hasActiveSmsProvider()) || nonProductionRuntime();
  smsReadyCache = { at: Date.now(), value };
  return value;
}

let emailReadyCache: { at: number; value: boolean } | null = null;

export function emailAuthReady() {
  if (nonProductionRuntime() && process.env.EMAIL_TEST_HELPER === '1') return true;
  if (process.env.EMAIL_OUTBOUND_READY === '1') return true;
  const provider = process.env.EMAIL_PROVIDER?.trim();
  if (nonProductionRuntime() && (!provider || provider === 'console')) return true;
  if (emailReadyCache && Date.now() - emailReadyCache.at < 30_000) return emailReadyCache.value;
  return false;
}

export async function refreshEmailAuthReady() {
  const { hasActiveEmailProvider } = await import('../messaging/email-runtime');
  const value =
    (await hasActiveEmailProvider()) ||
    (nonProductionRuntime() && process.env.EMAIL_TEST_HELPER === '1') ||
    process.env.EMAIL_OUTBOUND_READY === '1';
  emailReadyCache = { at: Date.now(), value };
  return value;
}

export function publicAuthMethods(methods: AuthMethodsSetting) {
  const googleEnv = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
  return {
    phoneOtp: methods.phoneOtp.enabled,
    emailPassword: methods.emailPassword.enabled,
    emailOtp: methods.emailOtp.enabled,
    magicLink: methods.magicLink.enabled,
    signupEnabled: methods.emailPassword.signupEnabled && methods.emailPassword.enabled,
    googleOAuth: methods.googleOAuth.enabled && googleEnv,
  };
}

export function phoneOtpEnabled(methods?: AuthMethodsSetting) {
  return (methods ?? defaultAuthMethodsSetting()).phoneOtp.enabled;
}

export async function ensurePhoneOtpEnabled() {
  const methods = await readAuthMethods();
  if (!methods.phoneOtp.enabled) return 'این روش ورود غیرفعال است';
  return null;
}

export function consoleSmsFallbackAllowed() {
  return nonProductionRuntime() || testHelperEnabled();
}