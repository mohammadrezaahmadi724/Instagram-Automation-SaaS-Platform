import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { normalizeIranMobile } from '../src/auth/phone';
import { satisfyAdminTotpGate } from './totp-test-helpers';
import { GET as metaStatus } from '../app/api/admin/meta/status/route';
import { POST as testWebhook } from '../app/api/admin/meta/test-webhook-verify/route';
import { GET as webhookGet } from '../app/api/webhooks/instagram/route';
import { POST as requestOtp } from '../app/api/auth/otp/request/route';
import { GET as readCode } from '../app/api/auth/otp/test-code/route';
import { POST as verifyOtp } from '../app/api/auth/otp/verify/route';
import { runMetaWebhookVerifyTest } from '../src/admin/meta-service';
import { csrfTokenForSession } from '../src/auth/csrf';
import { GET as metaIntegrationGet, PUT as metaIntegrationPut } from '../app/api/admin/integrations/meta/route';
import { getMetaConfig, invalidateMetaConfigCache } from '../src/integrations/meta-config';
import { META_INTEGRATION_PROVIDER, META_SETTING_KEYS } from '../src/integrations/meta-keys';

beforeAll(() => {
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
    throw new Error('DATABASE_URL and REDIS_URL are required');
  }
  process.env.SMS_PROVIDER = 'console';
  process.env.OTP_TEST_HELPER = '1';
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 16) {
    process.env.AUTH_SECRET = 'integration-auth-secret';
  }
  if (!process.env.ENCRYPTION_KEY) process.env.ENCRYPTION_KEY = '11'.repeat(32);
  if (!process.env.ENCRYPTION_KEY_ID) process.env.ENCRYPTION_KEY_ID = 'v1';
});

async function cleanupMetaIntegrationSettings() {
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  await db.integrationSetting.deleteMany({ where: { provider: META_INTEGRATION_PROVIDER } });
  invalidateMetaConfigCache();
}

test('meta webhook verify passes locally and rejects wrong token', async () => {
  await cleanupMetaIntegrationSettings();
  process.env.APP_URL = 'http://127.0.0.1:3000';
  process.env.META_WEBHOOK_VERIFY_TOKEN = 'integration-meta-verify-token';
  process.env.NODE_ENV = 'test';
  process.env.INSTAGRAM_API_MODE = 'mock';

  const fetchImpl = async (url: string) => {
    const response = await webhookGet(new Request(url));
    return { status: response.status, text: () => response.text() };
  };

  const pass = await runMetaWebhookVerifyTest({ fetchImpl });
  expect(pass.ok).toBe(true);
  expect(pass.steps.find((s) => s.id === 'positive')?.ok).toBe(true);
  expect(pass.steps.find((s) => s.id === 'negative')?.ok).toBe(true);

  const prev = process.env.META_WEBHOOK_VERIFY_TOKEN;
  process.env.META_WEBHOOK_VERIFY_TOKEN = '';
  await cleanupMetaIntegrationSettings();
  invalidateMetaConfigCache();
  const fail = await runMetaWebhookVerifyTest({ fetchImpl });
  process.env.META_WEBHOOK_VERIFY_TOKEN = prev;
  expect(fail.ok).toBe(false);
  expect(fail.steps[0]?.id).toBe('env');
});

function adminHeaders(sessionToken: string, csrf?: string) {
  const headers: Record<string, string> = {
    cookie: `directora_session=${sessionToken}`,
    host: '127.0.0.1:3000',
    'sec-fetch-site': 'same-origin',
  };
  if (csrf) headers['x-csrf-token'] = csrf;
  return headers;
}

async function loginSuperAdmin() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL required');
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 16) {
    process.env.AUTH_SECRET = 'integration-auth-secret';
  }
  const rawPhone = `0913${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
  const ip = `198.51.100.${randomInt(1, 200)}`;
  const headers = new Headers({
    'content-type': 'application/json',
    host: '127.0.0.1:3000',
    'x-directora-test-ip': ip,
  });
  await requestOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/request', {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: rawPhone }),
    }),
  );
  const helper = await readCode(
    new Request(`http://127.0.0.1:3000/api/auth/otp/test-code?phone=${rawPhone}`),
  );
  const { code } = (await helper.json()) as { code: string };
  const verified = await verifyOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/verify', {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: rawPhone, code }),
    }),
  );
  const token =
    /directora_session=([^;]+)/.exec(verified.headers.get('set-cookie') ?? '')?.[1] ?? '';
  const normalized = normalizeIranMobile(rawPhone);
  if (!normalized) throw new Error('phone normalize failed');
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const user = await db.user.update({
    where: { phoneE164: normalized },
    data: { isSuperAdmin: true },
  });
  await satisfyAdminTotpGate(user.id, token);
  return token;
}

test('admin meta status does not leak secrets', async () => {
  process.env.META_APP_SECRET = 'leak-sentinel-secret';
  process.env.META_WEBHOOK_VERIFY_TOKEN = 'leak-sentinel-verify';
  const token = await loginSuperAdmin();
  const response = await metaStatus(
    new Request('http://127.0.0.1:3000/api/admin/meta/status', {
      headers: { cookie: `directora_session=${token}`, host: '127.0.0.1:3000' },
    }),
  );
  expect(response.status).toBe(200);
  const text = await response.text();
  expect(text).not.toContain('leak-sentinel-secret');
  expect(text).not.toContain('leak-sentinel-verify');
});

test('non-admin cannot call meta test webhook', async () => {
  const rawPhone = `0912${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
  const ip = `198.51.100.${randomInt(1, 200)}`;
  const headers = new Headers({
    'content-type': 'application/json',
    host: '127.0.0.1:3000',
    'x-directora-test-ip': ip,
  });
  await requestOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/request', {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: rawPhone }),
    }),
  );
  const helper = await readCode(
    new Request(`http://127.0.0.1:3000/api/auth/otp/test-code?phone=${rawPhone}`),
  );
  const { code } = (await helper.json()) as { code: string };
  const verified = await verifyOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/verify', {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: rawPhone, code }),
    }),
  );
  const token =
    /directora_session=([^;]+)/.exec(verified.headers.get('set-cookie') ?? '')?.[1] ?? '';
  const csrf = csrfTokenForSession(token);
  const blocked = await testWebhook(
    new Request('http://127.0.0.1:3000/api/admin/meta/test-webhook-verify', {
      method: 'POST',
      headers: {
        cookie: `directora_session=${token}`,
        host: '127.0.0.1:3000',
        'sec-fetch-site': 'same-origin',
        'x-csrf-token': csrf ?? '',
      },
    }),
  );
  expect(blocked.status).toBe(403);
});

test('admin meta integrations GET never returns raw secrets', async () => {
  await cleanupMetaIntegrationSettings();
  process.env.META_APP_ID = '123456789012345';
  process.env.META_APP_SECRET = 'integration-full-app-secret-value';
  process.env.META_WEBHOOK_VERIFY_TOKEN = 'integration-webhook-token-32chars';
  invalidateMetaConfigCache();
  const token = await loginSuperAdmin();
  const response = await metaIntegrationGet(
    new Request('http://127.0.0.1:3000/api/admin/integrations/meta', {
      headers: adminHeaders(token),
    }),
  );
  expect(response.status).toBe(200);
  const body = (await response.json()) as {
    fields: { appSecret: { last4?: string }; webhookVerifyToken: { last4?: string } };
  };
  const text = JSON.stringify(body);
  expect(text).not.toContain('integration-full-app-secret-value');
  expect(text).not.toContain('integration-webhook-token-32chars');
  expect(body.fields.appSecret.configured).toBe(true);
  expect(body.fields.appSecret.last4).toBe('••••');
});

test('super-admin PUT stores secrets encrypted and DB overrides env for webhook verify', async () => {
  process.env.APP_URL = 'http://127.0.0.1:3000';
  process.env.META_WEBHOOK_VERIFY_TOKEN = 'env-only-webhook-token-xx';
  process.env.NODE_ENV = 'test';
  process.env.INSTAGRAM_API_MODE = 'mock';
  const dbToken = 'db-priority-webhook-token-ok';
  const dbSecret = 'db-stored-app-secret-xyz';
  const dbAppId = '987654321098765';
  invalidateMetaConfigCache();

  const token = await loginSuperAdmin();
  const csrf = csrfTokenForSession(token);
  const put = await metaIntegrationPut(
    new Request('http://127.0.0.1:3000/api/admin/integrations/meta', {
      method: 'PUT',
      headers: { ...adminHeaders(token, csrf ?? ''), 'content-type': 'application/json' },
      body: JSON.stringify({
        appId: dbAppId,
        appSecret: dbSecret,
        webhookVerifyToken: dbToken,
      }),
    }),
  );
  expect(put.status).toBe(200);
  const dto = (await put.json()) as { fields: { appId: { value?: string; source: string } } };
  expect(dto.fields.appId.value).toBe(dbAppId);
  expect(dto.fields.appId.source).toBe('db');

  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const secretRow = await db.integrationSetting.findUnique({
    where: {
      provider_key: { provider: META_INTEGRATION_PROVIDER, key: META_SETTING_KEYS.appSecret },
    },
  });
  expect(secretRow?.valuePlain).toBeNull();
  expect(secretRow?.valueEncrypted?.length).toBeGreaterThan(10);
  expect(secretRow?.last4).toBe(dbSecret.slice(-4));

  const config = await getMetaConfig();
  expect(config.webhookVerifyToken).toBe(dbToken);
  expect(config.sources.webhookVerifyToken).toBe('db');

  const fetchImpl = async (url: string) => {
    const response = await webhookGet(new Request(url));
    return { status: response.status, text: () => response.text() };
  };
  const pass = await runMetaWebhookVerifyTest({ fetchImpl });
  expect(pass.ok).toBe(true);
});

test('non-admin cannot PUT meta integrations', async () => {
  const rawPhone = `0914${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
  const ip = `198.51.100.${randomInt(1, 200)}`;
  const headers = new Headers({
    'content-type': 'application/json',
    host: '127.0.0.1:3000',
    'x-directora-test-ip': ip,
  });
  await requestOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/request', {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: rawPhone }),
    }),
  );
  const helper = await readCode(
    new Request(`http://127.0.0.1:3000/api/auth/otp/test-code?phone=${rawPhone}`),
  );
  const { code } = (await helper.json()) as { code: string };
  const verified = await verifyOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/verify', {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: rawPhone, code }),
    }),
  );
  const token =
    /directora_session=([^;]+)/.exec(verified.headers.get('set-cookie') ?? '')?.[1] ?? '';
  const csrf = csrfTokenForSession(token);
  const blocked = await metaIntegrationPut(
    new Request('http://127.0.0.1:3000/api/admin/integrations/meta', {
      method: 'PUT',
      headers: { ...adminHeaders(token, csrf ?? ''), 'content-type': 'application/json' },
      body: JSON.stringify({ appId: '111112222233333' }),
    }),
  );
  expect(blocked.status).toBe(403);
});