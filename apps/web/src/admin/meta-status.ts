export type VarState = 'set' | 'missing' | 'placeholder';

export type HostKind = 'domain' | 'ip' | 'localhost';

export type RedirectUriCompare = 'match' | 'mismatch' | 'missing';

const SENSITIVE_KEYS = [
  'META_APP_ID',
  'META_APP_SECRET',
  'META_WEBHOOK_VERIFY_TOKEN',
  'META_LOGIN_MODE',
  'ENCRYPTION_KEY',
  'ENCRYPTION_KEY_ID',
] as const;

export type SensitiveVarKey = (typeof SENSITIVE_KEYS)[number];

export type MetaUrls = {
  oauthRedirect: string;
  webhook: string;
  deauthorize: string;
  dataDeletion: string;
  privacy: string;
  terms: string;
  dataDeletionInstructions: string;
};

export function classifyEnvValue(value: string | undefined): VarState {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return 'missing';
  if (trimmed.startsWith('REPLACE_')) return 'placeholder';
  return 'set';
}

export function trimAppBase(appUrl: string): string {
  return appUrl.replace(/\/$/, '');
}

export function buildMetaUrls(appUrl: string): MetaUrls {
  const base = trimAppBase(appUrl);
  return {
    oauthRedirect: `${base}/api/instagram/oauth/callback`,
    webhook: `${base}/api/webhooks/instagram`,
    deauthorize: `${base}/api/instagram/deauthorize`,
    dataDeletion: `${base}/api/instagram/data-deletion`,
    privacy: `${base}/privacy`,
    terms: `${base}/terms`,
    dataDeletionInstructions: `${base}/data-deletion`,
  };
}

export function resolveAppUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.APP_URL?.trim();
  if (raw) return raw;
  return 'http://127.0.0.1:3000';
}

export function hostKindFromAppUrl(appUrl: string): HostKind {
  try {
    const { hostname } = new URL(appUrl);
    if (hostname === 'localhost' || hostname === '127.0.0.1') return 'localhost';
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) return 'ip';
    return 'domain';
  } catch {
    return 'localhost';
  }
}

export function appUrlUsesHttps(appUrl: string): boolean {
  try {
    return new URL(appUrl).protocol === 'https:';
  } catch {
    return false;
  }
}

export function compareOAuthRedirectUri(
  configured: string | undefined,
  computed: string,
): RedirectUriCompare {
  const state = classifyEnvValue(configured);
  if (state === 'missing') return 'missing';
  const normalized = trimAppBase((configured ?? '').trim());
  return normalized === computed ? 'match' : 'mismatch';
}

export function sensitiveVarStates(
  env: NodeJS.ProcessEnv = process.env,
): Record<SensitiveVarKey, VarState> {
  const out = {} as Record<SensitiveVarKey, VarState>;
  for (const key of SENSITIVE_KEYS) {
    out[key] = classifyEnvValue(env[key]);
  }
  return out;
}

export function metaOAuthConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return (
    classifyEnvValue(env.META_APP_ID) === 'set' && classifyEnvValue(env.META_APP_SECRET) === 'set'
  );
}

export function metaConnectionComplete(input: {
  vars: Record<SensitiveVarKey, VarState>;
  redirectCompare: RedirectUriCompare;
  webhookToken: VarState;
}): boolean {
  const base =
    input.vars.META_APP_ID === 'set' &&
    input.vars.META_APP_SECRET === 'set' &&
    input.webhookToken === 'set' &&
    input.vars.ENCRYPTION_KEY === 'set' &&
    input.vars.ENCRYPTION_KEY_ID === 'set';
  return base && input.redirectCompare === 'match';
}