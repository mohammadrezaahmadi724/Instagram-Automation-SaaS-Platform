import { decryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import { buildMetaUrls, classifyEnvValue, resolveAppUrl, trimAppBase } from '../admin/meta-status';
import { META_INTEGRATION_PROVIDER, META_SETTING_KEYS } from './meta-keys';

export type MetaConfigSource = 'db' | 'env' | 'none';

export type MetaConfigResolved = {
  appId: string | null;
  appSecret: string | null;
  webhookVerifyToken: string | null;
  oauthRedirectUri: string;
  sources: {
    appId: MetaConfigSource;
    appSecret: MetaConfigSource;
    webhookVerifyToken: MetaConfigSource;
    oauthRedirectUri: MetaConfigSource;
  };
};

type CacheEntry = { at: number; value: MetaConfigResolved };

let cache: CacheEntry | null = null;
const CACHE_MS = 5_000;

export function invalidateMetaConfigCache() {
  cache = null;
}

function encryptionKeys(env: NodeJS.ProcessEnv) {
  const key = env.ENCRYPTION_KEY?.trim();
  const keyId = env.ENCRYPTION_KEY_ID?.trim();
  if (!key || !keyId) return null;
  if (classifyEnvValue(key) !== 'set') return null;
  return { key, keyId };
}

function last4(value: string) {
  const trimmed = value.trim();
  if (trimmed.length < 4) return '••••';
  return trimmed.slice(-4);
}

function readEnvPlain(env: NodeJS.ProcessEnv, name: string): string | null {
  const raw = env[name]?.trim() ?? '';
  return classifyEnvValue(raw) === 'set' ? raw : null;
}

function defaultOAuthRedirect(env: NodeJS.ProcessEnv): string {
  const envUri = readEnvPlain(env, 'META_OAUTH_REDIRECT_URI');
  if (envUri) return trimAppBase(envUri);
  return buildMetaUrls(resolveAppUrl(env)).oauthRedirect;
}

async function loadDbRows() {
  const url = process.env.DATABASE_URL;
  if (!url) return [];
  const db = getPrisma(url);
  return db.integrationSetting.findMany({
    where: { provider: META_INTEGRATION_PROVIDER },
  });
}

function decryptRow(
  ciphertext: string | null | undefined,
  keyId: string | null | undefined,
  env: NodeJS.ProcessEnv,
): string | null {
  if (!ciphertext || !keyId) return null;
  const keys = encryptionKeys(env);
  if (!keys) return null;
  try {
    return decryptSecret({ keyId, ciphertext }, keys.key);
  } catch {
    return null;
  }
}

export async function getMetaConfig(env: NodeJS.ProcessEnv = process.env): Promise<MetaConfigResolved> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;

  const rows = await loadDbRows();
  const byKey = new Map(rows.map((row) => [row.key, row]));

  const sources = {
    appId: 'none' as MetaConfigSource,
    appSecret: 'none' as MetaConfigSource,
    webhookVerifyToken: 'none' as MetaConfigSource,
    oauthRedirectUri: 'none' as MetaConfigSource,
  };

  let appId: string | null = null;
  const appRow = byKey.get(META_SETTING_KEYS.appId);
  if (appRow?.valuePlain?.trim()) {
    appId = appRow.valuePlain.trim();
    sources.appId = 'db';
  } else {
    const fromEnv = readEnvPlain(env, 'META_APP_ID');
    if (fromEnv) {
      appId = fromEnv;
      sources.appId = 'env';
    }
  }

  let appSecret: string | null = null;
  const secretRow = byKey.get(META_SETTING_KEYS.appSecret);
  const secretFromDb = decryptRow(secretRow?.valueEncrypted, secretRow?.encryptionKeyId, env);
  if (secretFromDb) {
    appSecret = secretFromDb;
    sources.appSecret = 'db';
  } else {
    const fromEnv = readEnvPlain(env, 'META_APP_SECRET');
    if (fromEnv) {
      appSecret = fromEnv;
      sources.appSecret = 'env';
    }
  }

  let webhookVerifyToken: string | null = null;
  const webhookRow = byKey.get(META_SETTING_KEYS.webhookVerifyToken);
  const webhookFromDb = decryptRow(webhookRow?.valueEncrypted, webhookRow?.encryptionKeyId, env);
  if (webhookFromDb) {
    webhookVerifyToken = webhookFromDb;
    sources.webhookVerifyToken = 'db';
  } else {
    const fromEnv = readEnvPlain(env, 'META_WEBHOOK_VERIFY_TOKEN');
    if (fromEnv) {
      webhookVerifyToken = fromEnv;
      sources.webhookVerifyToken = 'env';
    }
  }

  let oauthRedirectUri = defaultOAuthRedirect(env);
  const redirectRow = byKey.get(META_SETTING_KEYS.oauthRedirectUri);
  if (redirectRow?.valuePlain?.trim()) {
    oauthRedirectUri = trimAppBase(redirectRow.valuePlain.trim());
    sources.oauthRedirectUri = 'db';
  } else if (readEnvPlain(env, 'META_OAUTH_REDIRECT_URI')) {
    sources.oauthRedirectUri = 'env';
  } else {
    sources.oauthRedirectUri = 'none';
  }

  const value: MetaConfigResolved = {
    appId,
    appSecret,
    webhookVerifyToken,
    oauthRedirectUri,
    sources,
  };
  cache = { at: Date.now(), value };
  return value;
}

export async function metaOAuthReady(env: NodeJS.ProcessEnv = process.env): Promise<boolean> {
  const config = await getMetaConfig(env);
  return Boolean(config.appId && config.appSecret);
}

export function maskLast4(source: MetaConfigSource, last4Stored: string | null): string | null {
  if (source === 'none') return null;
  if (last4Stored) return last4Stored;
  return '••••';
}

export function secretLast4Hint(last4Stored: string | null) {
  if (!last4Stored) return 'تنظیم شده ✓';
  return `تنظیم شده ✓ — ۴ نویسهٔ آخر: ••••${last4Stored}`;
}

export { last4 as metaValueLast4 };