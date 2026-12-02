import { randomBytes } from 'node:crypto';
import { instagramScopes, resolveInstagramMode } from '@directora/instagram';
import {
  appUrlUsesHttps,
  buildMetaUrls,
  compareOAuthRedirectUri,
  hostKindFromAppUrl,
  metaConnectionComplete,
  metaOAuthConfigured,
  resolveAppUrl,
  sensitiveVarStates,
  type HostKind,
  type MetaUrls,
  type RedirectUriCompare,
  type SensitiveVarKey,
  type VarState,
} from './meta-status';

export const META_WEBHOOK_SUBSCRIPTION_FIELDS = ['messages', 'comments', 'live_comments'] as const;

export type MetaAdminStatus = {
  appUrl: string;
  https: boolean;
  hostKind: HostKind;
  vars: Record<SensitiveVarKey, VarState>;
  oauthRedirectConfigured: string | null;
  oauthRedirectCompare: RedirectUriCompare;
  urls: MetaUrls;
  modes: {
    instagramApi: 'live' | 'mock';
    metaLoginMode: VarState;
  };
  oauthReady: boolean;
  connectionComplete: boolean;
  scopes: readonly string[];
  webhookFields: readonly string[];
};

export function readMetaAdminStatus(env: NodeJS.ProcessEnv = process.env): MetaAdminStatus {
  const appUrl = resolveAppUrl(env);
  const urls = buildMetaUrls(appUrl);
  const vars = sensitiveVarStates(env);
  const redirectRaw = env.META_OAUTH_REDIRECT_URI?.trim() ?? '';
  const redirectCompare = compareOAuthRedirectUri(env.META_OAUTH_REDIRECT_URI, urls.oauthRedirect);
  const oauthRedirectConfigured =
    redirectCompare === 'missing' ? null : trimDisplayUrl(redirectRaw);
  let instagramApi: 'live' | 'mock' = 'mock';
  try {
    instagramApi = resolveInstagramMode(env);
  } catch {
    instagramApi = 'mock';
  }
  const webhookToken = vars.META_WEBHOOK_VERIFY_TOKEN;
  return {
    appUrl,
    https: appUrlUsesHttps(appUrl),
    hostKind: hostKindFromAppUrl(appUrl),
    vars,
    oauthRedirectConfigured,
    oauthRedirectCompare: redirectCompare,
    urls,
    modes: {
      instagramApi,
      metaLoginMode: vars.META_LOGIN_MODE,
    },
    oauthReady: metaOAuthConfigured(env),
    connectionComplete: metaConnectionComplete({
      vars,
      redirectCompare,
      webhookToken,
    }),
    scopes: instagramScopes,
    webhookFields: META_WEBHOOK_SUBSCRIPTION_FIELDS,
  };
}

function trimDisplayUrl(value: string) {
  return value.replace(/\/$/, '');
}

export type WebhookVerifyStep = {
  id: 'env' | 'connect' | 'positive' | 'negative';
  ok: boolean;
  detail: string;
};

export type WebhookVerifyResult = {
  ok: boolean;
  warning?: string | undefined;
  steps: WebhookVerifyStep[];
};

type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<{ status: number; text(): Promise<string> }>;

export async function runMetaWebhookVerifyTest(options?: {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: FetchLike;
}): Promise<WebhookVerifyResult> {
  const env = options?.env ?? process.env;
  const status = readMetaAdminStatus(env);
  const token = env.META_WEBHOOK_VERIFY_TOKEN?.trim() ?? '';
  const steps: WebhookVerifyStep[] = [];

  if (status.vars.META_WEBHOOK_VERIFY_TOKEN !== 'set') {
    steps.push({
      id: 'env',
      ok: false,
      detail: 'META_WEBHOOK_VERIFY_TOKEN تنظیم نشده یا placeholder است.',
    });
    return { ok: false, steps };
  }
  steps.push({ id: 'env', ok: true, detail: 'توکن تأیید webhook در env موجود است.' });

  let warning: string | undefined;
  if (!status.https || status.hostKind !== 'domain') {
    warning =
      'APP_URL به HTTPS با دامنهٔ معتبر اشاره نمی‌کند. Meta از اینترنت به webhook شما نمی‌رسد؛ این تست فقط مسیر سرور→خودش را می‌سنجد.';
  }

  const fetchImpl = options?.fetchImpl ?? defaultFetch;
  const challenge = randomBytes(16).toString('hex');
  const positiveParams = new URLSearchParams({
    'hub.mode': 'subscribe',
    'hub.verify_token': token,
    'hub.challenge': challenge,
  });
  const positiveUrl = `${status.urls.webhook}?${positiveParams.toString()}`;

  try {
    const positive = await fetchImpl(positiveUrl, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5_000),
    });
    const body = await positive.text();
    if (positive.status === 200 && body === challenge) {
      steps.push({
        id: 'positive',
        ok: true,
        detail: 'پاسخ ۲۰۰ و challenge برگشت داده شد.',
      });
    } else {
      steps.push({
        id: 'positive',
        ok: false,
        detail: `پاسخ غیرمنتظره: وضعیت ${positive.status}، بدنه ${body.length > 80 ? `${body.slice(0, 80)}…` : body || '(خالی)'}.`,
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    steps.push({
      id: 'connect',
      ok: false,
      detail: `اتصال به webhook ناموفق: ${message}`,
    });
    return { ok: false, warning, steps };
  }

  const negativeParams = new URLSearchParams({
    'hub.mode': 'subscribe',
    'hub.verify_token': 'wrong-token-on-purpose',
    'hub.challenge': randomBytes(8).toString('hex'),
  });
  const negativeUrl = `${status.urls.webhook}?${negativeParams.toString()}`;
  try {
    const negative = await fetchImpl(negativeUrl, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5_000),
    });
    const negativeOk = negative.status === 403;
    steps.push({
      id: 'negative',
      ok: negativeOk,
      detail: negativeOk
        ? 'توکن اشتباه با ۴۰۳ رد شد.'
        : `انتظار ۴۰۳ بود؛ وضعیت ${negative.status}.`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    steps.push({
      id: 'negative',
      ok: false,
      detail: `تست منفی ناموفق: ${message}`,
    });
  }

  const ok = steps.every((step) => step.ok);
  return { ok, warning, steps };
}

async function defaultFetch(input: string, init?: RequestInit) {
  const response = await fetch(input, init);
  return { status: response.status, text: () => response.text() };
}