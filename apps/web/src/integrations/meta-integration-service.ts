import { randomBytes } from 'node:crypto';
import { encryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import { z } from 'zod';
import { writeAudit } from '../admin/audit';
import {
  appUrlUsesHttps,
  buildMetaUrls,
  classifyEnvValue,
  compareOAuthRedirectUri,
  hostKindFromAppUrl,
  metaConnectionComplete,
  resolveAppUrl,
  sensitiveVarStates,
  type VarState,
} from '../admin/meta-status';
import { resolveInstagramMode } from '@directora/instagram';
import { META_INTEGRATION_PROVIDER, META_SETTING_KEYS } from './meta-keys';
import {
  getMetaConfig,
  invalidateMetaConfigCache,
  maskLast4,
  metaOAuthReady,
  type MetaConfigSource,
} from './meta-config';

const META_PROVIDER = META_INTEGRATION_PROVIDER;
const GRAPH_HOST = 'https://graph.facebook.com';

const putSchema = z.object({
  appId: z.string().regex(/^\d{5,32}$/).optional(),
  appSecret: z.string().min(8).max(512).optional(),
  webhookVerifyToken: z.string().min(16).max(256).optional(),
  oauthRedirectUri: z.string().url().max(2048).optional(),
  clearOauthRedirectOverride: z.boolean().optional(),
});

const testRate = new Map<string, { count: number; resetAt: number }>();
const TEST_LIMIT = 10;
const TEST_WINDOW_MS = 60_000;

function database() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function encryptionKeys() {
  const key = process.env.ENCRYPTION_KEY?.trim();
  const keyId = process.env.ENCRYPTION_KEY_ID?.trim();
  if (!key || !keyId || classifyEnvValue(key) !== 'set') return null;
  return { key, keyId };
}

export type MetaFieldAdminView = {
  configured: boolean;
  source: MetaConfigSource;
  last4?: string;
  value?: string;
};

export type MetaIntegrationAdminDto = {
  appUrl: string;
  https: boolean;
  hostKind: ReturnType<typeof hostKindFromAppUrl>;
  urls: ReturnType<typeof buildMetaUrls>;
  apiMode: 'live' | 'mock';
  oauthRedirectUri: string;
  oauthRedirectCompare: 'match' | 'mismatch' | 'missing';
  oauthReady: boolean;
  connectionComplete: boolean;
  fields: {
    appId: MetaFieldAdminView;
    appSecret: MetaFieldAdminView;
    webhookVerifyToken: MetaFieldAdminView;
    oauthRedirectUri: MetaFieldAdminView & { readonly: boolean };
  };
};

export async function readMetaIntegrationAdminDto(
  env: NodeJS.ProcessEnv = process.env,
): Promise<MetaIntegrationAdminDto> {
  const config = await getMetaConfig(env);
  const appUrl = resolveAppUrl(env);
  const urls = buildMetaUrls(appUrl);
  let apiMode: 'live' | 'mock' = 'mock';
  try {
    apiMode = resolveInstagramMode(env);
  } catch {
    apiMode = 'mock';
  }

  const redirectCompare = compareOAuthRedirectUri(config.oauthRedirectUri, urls.oauthRedirect);
  const envVars = sensitiveVarStates(env);
  const webhookState: VarState = config.webhookVerifyToken ? 'set' : 'missing';
  const mergedVars = {
    ...envVars,
    META_APP_ID: config.appId ? 'set' : envVars.META_APP_ID,
    META_APP_SECRET: config.appSecret ? 'set' : envVars.META_APP_SECRET,
    META_WEBHOOK_VERIFY_TOKEN: config.webhookVerifyToken ? 'set' : envVars.META_WEBHOOK_VERIFY_TOKEN,
  } as typeof envVars;

  const db = database();
  const secretRow = db
    ? await db.integrationSetting.findUnique({
        where: { provider_key: { provider: META_PROVIDER, key: META_SETTING_KEYS.appSecret } },
      })
    : null;
  const webhookRow = db
    ? await db.integrationSetting.findUnique({
        where: { provider_key: { provider: META_PROVIDER, key: META_SETTING_KEYS.webhookVerifyToken } },
      })
    : null;

  return {
    appUrl,
    https: appUrlUsesHttps(appUrl),
    hostKind: hostKindFromAppUrl(appUrl),
    urls,
    apiMode,
    oauthRedirectUri: config.oauthRedirectUri,
    oauthRedirectCompare: redirectCompare,
    oauthReady: await metaOAuthReady(env),
    connectionComplete: metaConnectionComplete({
      vars: mergedVars,
      redirectCompare,
      webhookToken: webhookState,
    }),
    fields: {
      appId: {
        configured: Boolean(config.appId),
        source: config.sources.appId,
        ...(config.appId ? { value: config.appId } : {}),
      },
      appSecret: {
        configured: Boolean(config.appSecret),
        source: config.sources.appSecret,
        ...(maskLast4(config.sources.appSecret, secretRow?.last4 ?? null)
          ? { last4: maskLast4(config.sources.appSecret, secretRow?.last4 ?? null)! }
          : {}),
      },
      webhookVerifyToken: {
        configured: Boolean(config.webhookVerifyToken),
        source: config.sources.webhookVerifyToken,
        ...(maskLast4(config.sources.webhookVerifyToken, webhookRow?.last4 ?? null)
          ? {
              last4: maskLast4(config.sources.webhookVerifyToken, webhookRow?.last4 ?? null)!,
            }
          : {}),
      },
      oauthRedirectUri: {
        configured: true,
        source: config.sources.oauthRedirectUri,
        value: config.oauthRedirectUri,
        readonly: config.sources.oauthRedirectUri !== 'db',
      },
    },
  };
}

async function upsertPlain(
  key: string,
  valuePlain: string,
  actorUserId: string,
  clear = false,
) {
  const db = database();
  if (!db) throw new Error('DATABASE_URL required');
  if (clear) {
    await db.integrationSetting.deleteMany({ where: { provider: META_PROVIDER, key } });
    return;
  }
  await db.integrationSetting.upsert({
    where: { provider_key: { provider: META_PROVIDER, key } },
    create: {
      provider: META_PROVIDER,
      key,
      valuePlain,
      updatedByUserId: actorUserId,
    },
    update: {
      valuePlain,
      valueEncrypted: null,
      encryptionKeyId: null,
      last4: null,
      updatedByUserId: actorUserId,
    },
  });
}

async function upsertSecret(key: string, plaintext: string, actorUserId: string) {
  const keys = encryptionKeys();
  if (!keys) throw new Error('ENCRYPTION_KEY_NOT_CONFIGURED');
  const encrypted = encryptSecret(plaintext, keys.key, keys.keyId);
  const db = database();
  if (!db) throw new Error('DATABASE_URL required');
  const tail = plaintext.slice(-4);
  await db.integrationSetting.upsert({
    where: { provider_key: { provider: META_PROVIDER, key } },
    create: {
      provider: META_PROVIDER,
      key,
      valueEncrypted: encrypted.ciphertext,
      encryptionKeyId: encrypted.keyId,
      last4: tail,
      updatedByUserId: actorUserId,
    },
    update: {
      valuePlain: null,
      valueEncrypted: encrypted.ciphertext,
      encryptionKeyId: encrypted.keyId,
      last4: tail,
      updatedByUserId: actorUserId,
    },
  });
}

export async function saveMetaIntegrationFields(
  actorUserId: string,
  body: unknown,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, error: 'ورودی نامعتبر است.', status: 400 };
  }
  const input = parsed.data;
  const appUrl = resolveAppUrl();
  const defaultRedirect = buildMetaUrls(appUrl).oauthRedirect;

  try {
    if (input.appId !== undefined) {
      await upsertPlain(META_SETTING_KEYS.appId, input.appId, actorUserId);
      await writeAudit({
        actorUserId,
        action: 'integration.meta.app_id.update',
        targetType: 'integration_setting',
        meta: { field: 'app_id' },
      });
    }
    if (input.appSecret !== undefined) {
      await upsertSecret(META_SETTING_KEYS.appSecret, input.appSecret, actorUserId);
      await writeAudit({
        actorUserId,
        action: 'integration.meta.app_secret.update',
        targetType: 'integration_setting',
        meta: { field: 'app_secret', last4: input.appSecret.slice(-4) },
      });
    }
    if (input.webhookVerifyToken !== undefined) {
      await upsertSecret(
        META_SETTING_KEYS.webhookVerifyToken,
        input.webhookVerifyToken,
        actorUserId,
      );
      await writeAudit({
        actorUserId,
        action: 'integration.meta.webhook_token.update',
        targetType: 'integration_setting',
        meta: { field: 'webhook_verify_token', last4: input.webhookVerifyToken.slice(-4) },
      });
    }
    if (input.clearOauthRedirectOverride) {
      await upsertPlain(META_SETTING_KEYS.oauthRedirectUri, '', actorUserId, true);
      await writeAudit({
        actorUserId,
        action: 'integration.meta.oauth_redirect.clear',
        targetType: 'integration_setting',
      });
    } else if (input.oauthRedirectUri !== undefined) {
      const trimmed = input.oauthRedirectUri.replace(/\/$/, '');
      if (!trimmed.startsWith('https://')) {
        return { ok: false, error: 'Redirect URI باید HTTPS باشد.', status: 400 };
      }
      if (trimmed !== defaultRedirect && !appUrlUsesHttps(appUrl)) {
        return {
          ok: false,
          error: 'تا وقتی APP_URL HTTPS نیست، فقط redirect پیش‌فرض مجاز است.',
          status: 400,
        };
      }
      await upsertPlain(META_SETTING_KEYS.oauthRedirectUri, trimmed, actorUserId);
      await writeAudit({
        actorUserId,
        action: 'integration.meta.oauth_redirect.update',
        targetType: 'integration_setting',
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message === 'ENCRYPTION_KEY_NOT_CONFIGURED') {
      return { ok: false, error: 'کلید رمزنگاری (ENCRYPTION_KEY) تنظیم نشده است.', status: 503 };
    }
    return { ok: false, error: 'ذخیره انجام نشد.', status: 500 };
  }

  invalidateMetaConfigCache();
  return { ok: true };
}

export async function generateMetaWebhookVerifyToken(actorUserId: string) {
  const keys = encryptionKeys();
  if (!keys) return { ok: false as const, error: 'کلید رمزنگاری تنظیم نشده است.', status: 503 };
  const token = randomBytes(32).toString('hex');
  await upsertSecret(META_SETTING_KEYS.webhookVerifyToken, token, actorUserId);
  invalidateMetaConfigCache();
  await writeAudit({
    actorUserId,
    action: 'integration.meta.webhook_token.generate',
    targetType: 'integration_setting',
    meta: { last4: token.slice(-4) },
  });
  return { ok: true as const, tokenOnce: token };
}

function rateLimitTest(userId: string) {
  const now = Date.now();
  const entry = testRate.get(userId);
  if (!entry || entry.resetAt < now) {
    testRate.set(userId, { count: 1, resetAt: now + TEST_WINDOW_MS });
    return true;
  }
  if (entry.count >= TEST_LIMIT) return false;
  entry.count += 1;
  return true;
}

export type MetaConnectionTestResult = {
  ok: boolean;
  message: string;
};

export async function testMetaGraphConnection(
  actorUserId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<MetaConnectionTestResult> {
  if (!rateLimitTest(actorUserId)) {
    return { ok: false, message: 'تعداد درخواست تست زیاد است؛ یک دقیقه صبر کنید.' };
  }
  const config = await getMetaConfig();
  if (!config.appId || !config.appSecret) {
    return { ok: false, message: 'App ID و App Secret باید تنظیم شوند.' };
  }
  const url = new URL(`${GRAPH_HOST}/oauth/access_token`);
  url.searchParams.set('client_id', config.appId);
  url.searchParams.set('client_secret', config.appSecret);
  url.searchParams.set('grant_type', 'client_credentials');
  try {
    const response = await fetchImpl(url.toString(), {
      redirect: 'manual',
      signal: AbortSignal.timeout(8_000),
    });
    const text = await response.text();
    const ok = response.ok;
    await writeAudit({
      actorUserId,
      action: ok ? 'integration.meta.test.ok' : 'integration.meta.test.fail',
      targetType: 'integration_setting',
      meta: { httpStatus: response.status },
    });
    if (ok) return { ok: true, message: 'معتبر است ✓' };
    return {
      ok: false,
      message: `Meta پاسخ خطا داد (کد ${response.status}). جزئیات در سرور ثبت نشده است.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await writeAudit({
      actorUserId,
      action: 'integration.meta.test.fail',
      targetType: 'integration_setting',
      meta: { reason: 'timeout_or_network' },
    });
    return { ok: false, message: `اتصال به Meta ممکن نشد: ${message}` };
  }
}