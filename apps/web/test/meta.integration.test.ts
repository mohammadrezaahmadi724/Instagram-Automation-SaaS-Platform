import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { normalizeIranMobile } from '../src/auth/phone';
import { GET as metaStatus } from '../app/api/admin/meta/status/route';
import { POST as testWebhook } from '../app/api/admin/meta/test-webhook-verify/route';
import { GET as webhookGet } from '../app/api/webhooks/instagram/route';
import { POST as requestOtp } from '../app/api/auth/otp/request/route';
import { GET as readCode } from '../app/api/auth/otp/test-code/route';
import { POST as verifyOtp } from '../app/api/auth/otp/verify/route';
import { runMetaWebhookVerifyTest } from '../src/admin/meta-service';
import { csrfTokenForSession } from '../src/auth/csrf';

beforeAll(() => {
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
    throw new Error('DATABASE_URL and REDIS_URL are required');
  }
  process.env.SMS_PROVIDER = 'console';
  process.env.OTP_TEST_HELPER = '1';
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 16) {
    process.env.AUTH_SECRET = 'integration-auth-secret';
  }
});

test('meta webhook verify passes locally and rejects wrong token', async () => {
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
  const fail = await runMetaWebhookVerifyTest({ fetchImpl });
  process.env.META_WEBHOOK_VERIFY_TOKEN = prev;
  expect(fail.ok).toBe(false);
  expect(fail.steps[0]?.id).toBe('env');
});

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
  await db.user.update({
    where: { phoneE164: normalized },
    data: { isSuperAdmin: true },
  });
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