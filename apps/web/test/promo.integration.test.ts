import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { GET as listPromo, POST as createPromo } from '../app/api/admin/promo-codes/route';
import { PUT as togglePromo } from '../app/api/admin/promo-codes/[id]/route';
import { POST as requestOtp } from '../app/api/auth/otp/request/route';
import { GET as readCode } from '../app/api/auth/otp/test-code/route';
import { POST as verifyOtp } from '../app/api/auth/otp/verify/route';
import { csrfTokenForSession } from '../src/auth/csrf';
import { satisfyAdminTotpGate } from './totp-test-helpers';
import { normalizeIranMobile } from '../src/auth/phone';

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

function adminHeaders(sessionToken: string, extra?: { csrf?: boolean; method?: string }) {
  const headers: Record<string, string> = {
    cookie: `directora_session=${sessionToken}`,
    host: '127.0.0.1:3000',
    'sec-fetch-site': 'same-origin',
    origin: 'http://127.0.0.1:3000',
    'content-type': 'application/json',
  };
  if (extra?.csrf) {
    const csrf = csrfTokenForSession(sessionToken);
    if (csrf) headers['x-csrf-token'] = csrf;
  }
  return headers;
}

async function loginSession() {
  const rawPhone = `0914${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
  const ip = `198.51.100.${randomInt(1, 200)}`;
  const base = new Headers({
    'content-type': 'application/json',
    host: '127.0.0.1:3000',
    'x-directora-test-ip': ip,
  });
  await requestOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/request', {
      method: 'POST',
      headers: base,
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
      headers: base,
      body: JSON.stringify({ phone: rawPhone, code }),
    }),
  );
  const token = /directora_session=([^;]+)/.exec(verified.headers.get('set-cookie') ?? '')?.[1] ?? '';
  return { token, phoneE164: normalizeIranMobile(rawPhone) };
}

test('promo admin CRUD is super-admin only', async () => {
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const { token, phoneE164 } = await loginSession();
  const blocked = await listPromo(
    new Request('http://127.0.0.1:3000/api/admin/promo-codes', {
      headers: adminHeaders(token),
    }),
  );
  expect(blocked.status).toBe(403);

  const promoted = await db.user.update({ where: { phoneE164: phoneE164 ?? '' }, data: { isSuperAdmin: true } });
  await satisfyAdminTotpGate(promoted.id, token);
  const code = `INT${randomInt(1000, 9999)}`;
  const created = await createPromo(
    new Request('http://127.0.0.1:3000/api/admin/promo-codes', {
      method: 'POST',
      headers: adminHeaders(token, { csrf: true }),
      body: JSON.stringify({ code, percentOff: 15, maxRedemptions: 3 }),
    }),
  );
  expect(created.status).toBe(201);
  const { id } = (await created.json()) as { id: string };

  const listed = await listPromo(
    new Request('http://127.0.0.1:3000/api/admin/promo-codes', {
      headers: adminHeaders(token),
    }),
  );
  expect(listed.status).toBe(200);
  const body = (await listed.json()) as { codes: { id: string; code: string; isActive: boolean }[] };
  expect(body.codes.some((row) => row.id === id && row.code === code.toUpperCase())).toBe(true);

  const duplicate = await createPromo(
    new Request('http://127.0.0.1:3000/api/admin/promo-codes', {
      method: 'POST',
      headers: adminHeaders(token, { csrf: true }),
      body: JSON.stringify({ code, percentOff: 10 }),
    }),
  );
  expect(duplicate.status).toBe(409);

  const toggled = await togglePromo(
    new Request(`http://127.0.0.1:3000/api/admin/promo-codes/${id}`, {
      method: 'PUT',
      headers: adminHeaders(token, { csrf: true }),
      body: JSON.stringify({ isActive: false }),
    }),
    { params: Promise.resolve({ id }) },
  );
  expect(toggled.status).toBe(200);
  const row = await db.billingPromoCode.findUniqueOrThrow({ where: { id } });
  expect(row.isActive).toBe(false);
});