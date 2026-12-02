import type { AuthMethodsSetting } from '@directora/core';
import { getPrisma } from '@directora/db';
import {
  emailAuthReady,
  invalidateAuthMethodsCache,
  parseAuthMethods,
  readAuthMethods,
  refreshSmsAuthReady,
  refreshEmailAuthReady,
  smsAuthReady,
} from '../auth/auth-methods';
import { googleOAuthEnvReady } from '../auth/google-oauth';
import { writeAudit } from './audit';

function prisma() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

async function usableCount(methods: AuthMethodsSetting) {
  let count = 0;
  if (methods.phoneOtp.enabled && ((await refreshSmsAuthReady()) || smsAuthReady())) count += 1;
  if (methods.emailPassword.enabled && ((await refreshEmailAuthReady()) || emailAuthReady())) count += 1;
  if (methods.googleOAuth.enabled && googleOAuthEnvReady()) count += 1;
  return count;
}

export async function adminReadAuthMethods() {
  const methods = await readAuthMethods();
  const phoneReady = (await refreshSmsAuthReady()) || smsAuthReady();
  return {
    methods,
    readiness: {
      phoneOtp: phoneReady ? 'ready' : 'needs_sms',
      emailPassword: (await refreshEmailAuthReady()) || emailAuthReady() ? 'ready' : 'needs_email',
      emailOtp: 'needs_email',
      magicLink: 'needs_email',
      googleOAuth: googleOAuthEnvReady() ? 'ready' : 'needs_google_env',
    },
  };
}

export async function adminUpdateAuthMethods(actorUserId: string, raw: unknown) {
  const db = prisma();
  if (!db) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  const current = await readAuthMethods();
  const next = parseAuthMethods(raw);
  if ((await usableCount(next)) < 1) {
    return { ok: false as const, status: 400, error: 'حداقل یک روش ورود باید فعال بماند' };
  }
  await db.systemSetting.upsert({
    where: { key: 'auth.methods' },
    create: { key: 'auth.methods', valueJson: next as object, updatedByUserId: actorUserId },
    update: { valueJson: next as object, updatedByUserId: actorUserId },
  });
  invalidateAuthMethodsCache();
  await writeAudit({
    actorUserId,
    action: 'auth.methods.update',
    targetType: 'system_setting',
    targetId: 'auth.methods',
    meta: { before: current, after: next },
  });
  return { ok: true as const, data: next };
}