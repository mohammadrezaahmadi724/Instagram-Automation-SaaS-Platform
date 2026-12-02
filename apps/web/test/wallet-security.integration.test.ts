import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { POST as creditWallet } from '../app/api/admin/wallet/credit/route';
import { GET as walletGet } from '../app/api/wallet/route';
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

async function loginPhone() {
  const rawPhone = `0919${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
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
  return { token, phoneE164: normalizeIranMobile(rawPhone) ?? '' };
}

test('wallet balance is tenant-scoped and admin credit requires super-admin', async () => {
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const userA = await loginPhone();
  const userB = await loginPhone();
  expect(userA.token).toBeTruthy();
  expect(userB.token).toBeTruthy();

  const promoted = await db.user.update({ where: { phoneE164: userA.phoneE164 }, data: { isSuperAdmin: true } });
  await satisfyAdminTotpGate(promoted.id, userA.token);

  const workspaceA = (
    await db.membership.findFirstOrThrow({
      where: { user: { phoneE164: userA.phoneE164 } },
      select: { workspaceId: true },
    })
  ).workspaceId;
  const workspaceB = (
    await db.membership.findFirstOrThrow({
      where: { user: { phoneE164: userB.phoneE164 } },
      select: { workspaceId: true },
    })
  ).workspaceId;
  expect(workspaceA).not.toBe(workspaceB);

  const amountRial = 77_000n;
  const adminCsrf = csrfTokenForSession(userA.token);
  const credited = await creditWallet(
    new Request('http://127.0.0.1:3000/api/admin/wallet/credit', {
      method: 'POST',
      headers: {
        cookie: `directora_session=${userA.token}`,
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
        'x-csrf-token': adminCsrf ?? '',
        'sec-fetch-site': 'same-origin',
      },
      body: JSON.stringify({
        workspaceId: workspaceB,
        amountRial: amountRial.toString(),
        reason: 'تست tenant کیف',
      }),
    }),
  );
  expect(credited.status).toBe(201);

  const walletB = await walletGet(
    new Request('http://127.0.0.1:3000/api/wallet', {
      headers: { cookie: `directora_session=${userB.token}` },
    }),
  );
  expect(walletB.status).toBe(200);
  expect(((await walletB.json()) as { balanceRial: string }).balanceRial).toBe(amountRial.toString());

  const walletA = await walletGet(
    new Request('http://127.0.0.1:3000/api/wallet', {
      headers: { cookie: `directora_session=${userA.token}` },
    }),
  );
  expect(walletA.status).toBe(200);
  expect(((await walletA.json()) as { balanceRial: string }).balanceRial).toBe('0');

  const userBCsrf = csrfTokenForSession(userB.token);
  const denied = await creditWallet(
    new Request('http://127.0.0.1:3000/api/admin/wallet/credit', {
      method: 'POST',
      headers: {
        cookie: `directora_session=${userB.token}`,
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
        'x-csrf-token': userBCsrf ?? '',
        'sec-fetch-site': 'same-origin',
      },
      body: JSON.stringify({
        workspaceId: workspaceB,
        amountRial: '1000',
        reason: 'تلاش غیرمجاز',
      }),
    }),
  );
  expect(denied.status).toBe(403);
});