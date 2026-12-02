import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { POST as creditWallet } from '../app/api/admin/wallet/credit/route';
import { GET as walletGet } from '../app/api/wallet/route';
import { GET as gatewayGet } from '../app/api/wallet/gateway/route';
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
  const rawPhone = `0918${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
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

test('super admin credits workspace wallet and user sees balance', async () => {
  const { token, phoneE164 } = await loginPhone();
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const user = await db.user.update({ where: { phoneE164 }, data: { isSuperAdmin: true } });
  await satisfyAdminTotpGate(user.id, token);
  const membership = await db.membership.findFirstOrThrow({
    where: { userId: user.id },
    select: { workspaceId: true },
  });
  const workspaceId = membership.workspaceId;
  const amountRial = 50_000n;
  const csrf = csrfTokenForSession(token);
  const credited = await creditWallet(
    new Request('http://127.0.0.1:3000/api/admin/wallet/credit', {
      method: 'POST',
      headers: {
        cookie: `directora_session=${token}`,
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
        'x-csrf-token': csrf ?? '',
        'sec-fetch-site': 'same-origin',
      },
      body: JSON.stringify({
        workspaceId,
        amountRial: amountRial.toString(),
        reason: 'تست integration شارژ',
      }),
    }),
  );
  expect(credited.status).toBe(201);
  const body = (await credited.json()) as { balanceRial: string };
  expect(body.balanceRial).toBe(amountRial.toString());

  const overview = await walletGet(
    new Request('http://127.0.0.1:3000/api/wallet', {
      headers: { cookie: `directora_session=${token}` },
    }),
  );
  expect(overview.status).toBe(200);
  const wallet = (await overview.json()) as { balanceRial: string; ledger: { direction: string }[] };
  expect(wallet.balanceRial).toBe(amountRial.toString());
  expect(wallet.ledger.some((row) => row.direction === 'IN')).toBe(true);

  const gateway = await gatewayGet(
    new Request('http://127.0.0.1:3000/api/wallet/gateway', {
      headers: { cookie: `directora_session=${token}` },
    }),
  );
  expect(gateway.status).toBe(200);
  const gatewayBody = (await gateway.json()) as { onlineTopUpAvailable: boolean; reason: string };
  expect(gatewayBody.onlineTopUpAvailable).toBe(false);
  expect(gatewayBody.reason).toBe('ADR-007');

  const audit = await db.auditLog.findFirst({
    where: { action: 'wallet.admin_credit', targetId: workspaceId },
    orderBy: { createdAt: 'desc' },
  });
  expect(audit?.actorUserId).toBe(user.id);
  expect(audit?.targetType).toBe('workspace');
});