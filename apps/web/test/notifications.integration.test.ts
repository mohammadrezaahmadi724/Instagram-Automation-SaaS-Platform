import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { GET as listNotifications } from '../app/api/notifications/route';
import { POST as readNotification } from '../app/api/notifications/[id]/read/route';
import { POST as requestOtp } from '../app/api/auth/otp/request/route';
import { GET as readCode } from '../app/api/auth/otp/test-code/route';
import { POST as verifyOtp } from '../app/api/auth/otp/verify/route';
import { csrfTokenForSession } from '../src/auth/csrf';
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

async function loginSession() {
  const rawPhone = `0915${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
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

test('in-app notifications are scoped to owning user', async () => {
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const userA = await loginSession();
  const userB = await loginSession();
  const rowA = await db.user.findUniqueOrThrow({ where: { phoneE164: userA.phoneE164 ?? '' } });
  const rowB = await db.user.findUniqueOrThrow({ where: { phoneE164: userB.phoneE164 ?? '' } });
  expect(rowB.id).not.toBe(rowA.id);

  const created = await db.inAppNotification.create({
    data: {
      userId: rowA.id,
      titleFa: 'تست',
      bodyFa: 'فقط کاربر الف',
      eventKey: 'integration.test',
    },
  });

  const listB = await listNotifications(
    new Request('http://127.0.0.1:3000/api/notifications', {
      headers: { cookie: `directora_session=${userB.token}` },
    }),
  );
  expect(listB.status).toBe(200);
  const bodyB = (await listB.json()) as { items: { id: string }[] };
  expect(bodyB.items.some((item) => item.id === created.id)).toBe(false);

  const listA = await listNotifications(
    new Request('http://127.0.0.1:3000/api/notifications', {
      headers: { cookie: `directora_session=${userA.token}` },
    }),
  );
  const bodyA = (await listA.json()) as { items: { id: string }[] };
  expect(bodyA.items.some((item) => item.id === created.id)).toBe(true);

  const csrf = csrfTokenForSession(userB.token);
  const stolen = await readNotification(
    new Request(`http://127.0.0.1:3000/api/notifications/${created.id}/read`, {
      method: 'POST',
      headers: {
        cookie: `directora_session=${userB.token}`,
        host: '127.0.0.1:3000',
        'sec-fetch-site': 'same-origin',
        origin: 'http://127.0.0.1:3000',
        'x-csrf-token': csrf ?? '',
      },
    }),
    { params: Promise.resolve({ id: created.id }) },
  );
  expect(stolen.status).toBe(404);
  const fresh = await db.inAppNotification.findUniqueOrThrow({ where: { id: created.id } });
  expect(fresh.readAt).toBeNull();
});