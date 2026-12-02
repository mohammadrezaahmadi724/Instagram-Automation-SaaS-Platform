import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { totpNow } from '@directora/core';
import { beforeAll, expect, test } from 'vitest';
import { POST as requestOtp } from '../app/api/auth/otp/request/route';
import { GET as readCode } from '../app/api/auth/otp/test-code/route';
import { POST as verifyOtp } from '../app/api/auth/otp/verify/route';
import { POST as totpSetup } from '../app/api/auth/totp/setup/route';
import { POST as totpConfirm } from '../app/api/auth/totp/confirm/route';
import { POST as totpVerify } from '../app/api/auth/totp/verify/route';
import { csrfTokenForSession } from '../src/auth/csrf';
import { normalizeIranMobile } from '../src/auth/phone';

beforeAll(() => {
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
    throw new Error('DATABASE_URL and REDIS_URL required');
  }
  process.env.SMS_PROVIDER = 'console';
  process.env.OTP_TEST_HELPER = '1';
  if (!process.env.AUTH_SECRET) process.env.AUTH_SECRET = 'integration-auth-secret';
  if (!process.env.ENCRYPTION_KEY) process.env.ENCRYPTION_KEY = '11'.repeat(32);
  if (!process.env.ENCRYPTION_KEY_ID) process.env.ENCRYPTION_KEY_ID = 'v1';
});

async function login() {
  const rawPhone = `0918${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
  const headers = new Headers({
    'content-type': 'application/json',
    host: '127.0.0.1:3000',
    'x-directora-test-ip': `198.51.100.${randomInt(1, 200)}`,
  });
  await requestOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/request', {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: rawPhone }),
    }),
  );
  const { code } = ((await (
    await readCode(new Request(`http://127.0.0.1:3000/api/auth/otp/test-code?phone=${rawPhone}`))
  ).json())) as { code: string };
  const verified = await verifyOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/verify', {
      method: 'POST',
      headers,
      body: JSON.stringify({ phone: rawPhone, code }),
    }),
  );
  const token = /directora_session=([^;]+)/.exec(verified.headers.get('set-cookie') ?? '')?.[1] ?? '';
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const user = await db.user.findUniqueOrThrow({ where: { phoneE164: normalizeIranMobile(rawPhone) ?? '' } });
  return { token, userId: user.id };
}

test('totp setup confirm and session verify for super admin', async () => {
  const { token, userId } = await login();
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  await db.user.update({ where: { id: userId }, data: { isSuperAdmin: true } });
  const csrf = csrfTokenForSession(token);
  const setup = await totpSetup(
    new Request('http://127.0.0.1:3000/api/auth/totp/setup', {
      method: 'POST',
      headers: {
        cookie: `directora_session=${token}`,
        host: '127.0.0.1:3000',
        'x-csrf-token': csrf,
        'sec-fetch-site': 'same-origin',
      },
    }),
  );
  expect(setup.status).toBe(200);
  const setupBody = (await setup.json()) as { secret: string };
  const confirm = await totpConfirm(
    new Request('http://127.0.0.1:3000/api/auth/totp/confirm', {
      method: 'POST',
      headers: {
        cookie: `directora_session=${token}`,
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
        'x-csrf-token': csrf,
        'sec-fetch-site': 'same-origin',
      },
      body: JSON.stringify({ code: totpNow(setupBody.secret) }),
    }),
  );
  expect(confirm.status).toBe(200);
  const backupBody = (await confirm.json()) as { backupCodes: string[] };
  expect(backupBody.backupCodes.length).toBe(10);

  await db.session.updateMany({
    where: { userId },
    data: { totpVerifiedAt: null },
  });
  const verify = await totpVerify(
    new Request('http://127.0.0.1:3000/api/auth/totp/verify', {
      method: 'POST',
      headers: {
        cookie: `directora_session=${token}`,
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
        'x-csrf-token': csrf,
        'sec-fetch-site': 'same-origin',
      },
      body: JSON.stringify({ code: totpNow(setupBody.secret) }),
    }),
  );
  expect(verify.status).toBe(200);
});