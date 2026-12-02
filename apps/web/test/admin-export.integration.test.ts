import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { GET as exportUsers } from '../app/api/admin/users/export/route';
import { POST as requestOtp } from '../app/api/auth/otp/request/route';
import { GET as readCode } from '../app/api/auth/otp/test-code/route';
import { POST as verifyOtp } from '../app/api/auth/otp/verify/route';
import { normalizeIranMobile } from '../src/auth/phone';
import { satisfyAdminTotpGate } from './totp-test-helpers';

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

test('admin users csv export is super-admin only', async () => {
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const rawPhone = `0916${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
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
  const token = /directora_session=([^;]+)/.exec(verified.headers.get('set-cookie') ?? '')?.[1] ?? '';
  const blocked = await exportUsers(
    new Request('http://127.0.0.1:3000/api/admin/users/export', {
      headers: { cookie: `directora_session=${token}` },
    }),
  );
  expect(blocked.status).toBe(403);
  const promoted = await db.user.update({
    where: { phoneE164: normalizeIranMobile(rawPhone) ?? '' },
    data: { isSuperAdmin: true },
  });
  await satisfyAdminTotpGate(promoted.id, token);
  const csv = await exportUsers(
    new Request('http://127.0.0.1:3000/api/admin/users/export', {
      headers: { cookie: `directora_session=${token}` },
    }),
  );
  expect(csv.status).toBe(200);
  expect(csv.headers.get('content-type')).toContain('text/csv');
  const text = await csv.text();
  expect(text).toContain('phoneE164');
  expect(text).toContain(normalizeIranMobile(rawPhone) ?? '');
});