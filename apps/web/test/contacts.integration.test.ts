import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { POST as requestOtp } from '../app/api/auth/otp/request/route';
import { GET as readCode } from '../app/api/auth/otp/test-code/route';
import { POST as verifyOtp } from '../app/api/auth/otp/verify/route';
import { csrfTokenForSession } from '../src/auth/csrf';
import { GET as listContacts } from '../app/api/contacts/route';
import { POST as createContact } from '../app/api/contacts/route';
import { normalizeIranMobile } from '../src/auth/phone';

beforeAll(() => {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL برای integration الزامی است');
  }
  process.env.SMS_PROVIDER = 'console';
  process.env.OTP_TEST_HELPER = '1';
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 16) {
    process.env.AUTH_SECRET = 'integration-auth-secret';
  }
  process.env.APP_ENV = 'development';
  process.env.NODE_ENV = 'test';
});

function phone() {
  return `0912${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
}

async function post(
  handler: (request: Request) => Promise<Response>,
  url: string,
  body: unknown,
  cookie?: string,
  ip?: string,
) {
  const headers = new Headers({ 'content-type': 'application/json', host: '127.0.0.1:3000' });
  if (ip) headers.set('x-directora-test-ip', ip);
  if (cookie) {
    headers.set('cookie', `directora_session=${cookie}`);
    const csrf = csrfTokenForSession(cookie);
    if (csrf) headers.set('x-csrf-token', csrf);
  }
  headers.set('sec-fetch-site', 'same-origin');
  headers.set('origin', 'http://127.0.0.1:3000');
  return handler(new Request(url, { method: 'POST', headers, body: JSON.stringify(body) }));
}

async function loginSession() {
  const rawPhone = phone();
  const ip = `198.51.100.${randomInt(1, 200)}`;
  await post(requestOtp, 'http://127.0.0.1:3000/api/auth/otp/request', { phone: rawPhone }, undefined, ip);
  const helper = await readCode(
    new Request(`http://127.0.0.1:3000/api/auth/otp/test-code?phone=${rawPhone}`),
  );
  const { code } = (await helper.json()) as { code: string };
  const verified = await post(
    verifyOtp,
    'http://127.0.0.1:3000/api/auth/otp/verify',
    { phone: rawPhone, code },
    undefined,
  );
  const setCookie = verified.headers.get('set-cookie') ?? '';
  return {
    token: /directora_session=([^;]+)/.exec(setCookie)?.[1] ?? '',
    phoneE164: normalizeIranMobile(rawPhone),
  };
}

test('contacts stay scoped to active workspace', async () => {
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const first = await loginSession();
  const second = await loginSession();
  expect(first.token).toBeTruthy();
  expect(second.token).toBeTruthy();

  const userA = await db.user.findUniqueOrThrow({
    where: { phoneE164: first.phoneE164 ?? '' },
    include: { memberships: true },
  });
  const userB = await db.user.findUniqueOrThrow({
    where: { phoneE164: second.phoneE164 ?? '' },
    include: { memberships: true },
  });
  const workspaceA = userA.memberships[0]?.workspaceId ?? '';
  const workspaceB = userB.memberships[0]?.workspaceId ?? '';
  expect(workspaceA).not.toBe(workspaceB);

  const created = await post(
    createContact,
    'http://127.0.0.1:3000/api/contacts',
    {
      displayName: 'مخاطب آزمون',
      instagramUsername: 'tenant_a_only',
      tags: ['vip'],
    },
    first.token,
  );
  expect(created.status).toBe(201);

  const listedA = await listContacts(
    new Request('http://127.0.0.1:3000/api/contacts', {
      headers: { cookie: `directora_session=${first.token}` },
    }),
  );
  const bodyA = (await listedA.json()) as { contacts: { instagramUsername: string | null }[] };
  expect(bodyA.contacts.some((c) => c.instagramUsername === 'tenant_a_only')).toBe(true);

  const listedB = await listContacts(
    new Request('http://127.0.0.1:3000/api/contacts', {
      headers: { cookie: `directora_session=${second.token}` },
    }),
  );
  const bodyB = (await listedB.json()) as { contacts: { instagramUsername: string | null }[] };
  expect(bodyB.contacts.some((c) => c.instagramUsername === 'tenant_a_only')).toBe(false);

  const leaked = await db.workspaceContact.findFirst({
    where: { instagramUsername: 'tenant_a_only', workspaceId: workspaceB },
  });
  expect(leaked).toBeNull();
});