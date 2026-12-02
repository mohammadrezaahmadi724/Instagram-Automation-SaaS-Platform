import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { GET as listUsers } from '../app/api/admin/users/route';
import { GET as getUser, PATCH as patchUser } from '../app/api/admin/users/[id]/route';
import { POST as adjustSubscription } from '../app/api/admin/users/[id]/subscription-adjust/route';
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

async function loginSuperAdmin() {
  const rawPhone = `0917${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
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
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const user = await db.user.update({
    where: { phoneE164: normalizeIranMobile(rawPhone) ?? '' },
    data: { isSuperAdmin: true },
  });
  await satisfyAdminTotpGate(user.id, token);
  return { token, userId: user.id };
}

test('admin can set internal note and filter trial users', async () => {
  const { token, userId } = await loginSuperAdmin();
  const note = `crm-note-${randomInt(1000, 9999)}`;
  const patch = await patchUser(
    new Request(`http://127.0.0.1:3000/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: {
        cookie: `directora_session=${token}`,
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ adminInternalNote: note }),
    }),
    { params: Promise.resolve({ id: userId }) },
  );
  expect(patch.status).toBe(200);
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const saved = await db.user.findUniqueOrThrow({ where: { id: userId } });
  expect(saved.adminInternalNote).toBe(note);

  const trialList = await listUsers(
    new Request('http://127.0.0.1:3000/api/admin/users?page=1&pageSize=15&sub=TRIAL', {
      headers: { cookie: `directora_session=${token}` },
    }),
  );
  expect(trialList.status).toBe(200);
  const body = (await trialList.json()) as { users: { id: string }[] };
  expect(body.users.some((row) => row.id === userId)).toBe(true);

  const channelPatch = await patchUser(
    new Request(`http://127.0.0.1:3000/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: {
        cookie: `directora_session=${token}`,
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ acquisitionChannel: 'WEBSITE' }),
    }),
    { params: Promise.resolve({ id: userId }) },
  );
  expect(channelPatch.status).toBe(200);

  const detail = await getUser(
    new Request(`http://127.0.0.1:3000/api/admin/users/${userId}`, {
      headers: { cookie: `directora_session=${token}`, host: '127.0.0.1:3000' },
    }),
    { params: Promise.resolve({ id: userId }) },
  );
  expect(detail.status).toBe(200);
  const detailBody = (await detail.json()) as { user: { acquisitionChannel: string | null } };
  expect(detailBody.user.acquisitionChannel).toBe('WEBSITE');

  const membership = await db.membership.findFirstOrThrow({ where: { userId } });
  const subBefore = await db.subscription.findFirst({
    where: { workspaceId: membership.workspaceId },
    orderBy: { endsAt: 'desc' },
  });
  if (!subBefore) throw new Error('subscription missing');
  const endsBefore = subBefore.endsAt.getTime();
  const adjust = await adjustSubscription(
    new Request(`http://127.0.0.1:3000/api/admin/users/${userId}/subscription-adjust`, {
      method: 'POST',
      headers: {
        cookie: `directora_session=${token}`,
        host: '127.0.0.1:3000',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        workspaceId: membership.workspaceId,
        daysDelta: 2,
        reason: 'تست ادغام 08d',
        confirmed: true,
      }),
    }),
    { params: Promise.resolve({ id: userId }) },
  );
  expect(adjust.status).toBe(200);
  const subAfter = await db.subscription.findUniqueOrThrow({ where: { id: subBefore.id } });
  expect(subAfter.endsAt.getTime() - endsBefore).toBe(2 * 86_400_000);
});