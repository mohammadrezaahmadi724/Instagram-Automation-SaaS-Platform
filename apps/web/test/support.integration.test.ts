import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { beforeAll, expect, test } from 'vitest';
import { GET as receiptImage } from '../app/api/admin/receipts/[id]/image/route';
import { POST as approveReceipt } from '../app/api/admin/receipts/[id]/approve/route';
import { POST as supportSubmit } from '../app/api/support/contributions/route';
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

function phone() {
  return `0914${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
}

test('support contribution creates SUPPORT receipt and admin approves without subscription', async () => {
  const dbUrl = process.env.DATABASE_URL ?? '';
  const db = getPrisma(dbUrl);
  await db.systemSetting.upsert({
    where: { key: 'payment.support' },
    create: {
      key: 'payment.support',
      valueJson: {
        enabled: true,
        cardNumber: '6037-9912-3456-7890',
        accountHolderName: 'تست',
        suggestedAmountsRial: ['500000'],
        customAmountEnabled: false,
      },
    },
    update: {
      valueJson: {
        enabled: true,
        cardNumber: '6037-9912-3456-7890',
        accountHolderName: 'تست',
        suggestedAmountsRial: ['500000'],
        customAmountEnabled: false,
      },
    },
  });

  const png = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52, 0, 0, 0,
    1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 0x1f, 0x15, 0xc4, 0x89, 0, 0, 0, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78,
    0x9c, 0x63, 0, 1, 0, 0, 0x05, 0, 1, 0xd, 0xa, 0x2d, 0xb4, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82,
  ]);
  const form = new FormData();
  form.set('amountRial', '500000');
  form.set('referenceCode', `SUP${randomInt(1000, 9999)}`);
  form.set('payerCardLast4', '1234');
  form.set('paidAt', new Date().toISOString().slice(0, 10));
  form.set('displayName', 'حامی تست');
  form.set('anonymous', 'false');
  form.set('receiptImage', new File([png], 'receipt.png', { type: 'image/png' }));

  const ip = `203.0.113.${randomInt(1, 200)}`;
  const created = await supportSubmit(
    new Request('http://127.0.0.1:3000/api/support/contributions', {
      method: 'POST',
      headers: { 'x-directora-test-ip': ip, host: '127.0.0.1:3000' },
      body: form,
    }),
  );
  expect(created.status).toBe(201);
  const { id } = (await created.json()) as { id: string };
  const row = await db.paymentReceipt.findUnique({ where: { id } });
  expect(row?.kind).toBe('SUPPORT');
  expect(row?.planId).toBeNull();
  expect(row?.workspaceId).toBeNull();

  const rawPhone = phone();
  await requestOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/request', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        host: '127.0.0.1:3000',
        'x-directora-test-ip': ip,
      },
      body: JSON.stringify({ phone: rawPhone }),
    }),
  );
  const helper = await readCode(
    new Request(`http://127.0.0.1:3000/api/auth/otp/test-code?phone=${rawPhone}`),
  );
  const code = ((await helper.json()) as { code: string }).code;
  const verified = await verifyOtp(
    new Request('http://127.0.0.1:3000/api/auth/otp/verify', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        host: '127.0.0.1:3000',
        'x-directora-test-ip': ip,
      },
      body: JSON.stringify({ phone: rawPhone, code }),
    }),
  );
  const token = /directora_session=([^;]+)/.exec(verified.headers.get('set-cookie') ?? '')?.[1] ?? '';
  const user = await db.user.update({
    where: { phoneE164: normalizeIranMobile(rawPhone) ?? '' },
    data: { isSuperAdmin: true },
  });
  expect(user.isSuperAdmin).toBe(true);
  await satisfyAdminTotpGate(user.id, token);

  const approved = await approveReceipt(
    new Request(`http://127.0.0.1:3000/api/admin/receipts/${id}/approve`, {
      method: 'POST',
      headers: { cookie: `directora_session=${token}`, host: '127.0.0.1:3000' },
    }),
    { params: Promise.resolve({ id }) },
  );
  expect(approved.status).toBe(200);
  const after = await db.paymentReceipt.findUnique({ where: { id } });
  expect(after?.status).toBe('APPROVED');
  expect(after?.subscriptionId).toBeNull();

  const image = await receiptImage(
    new Request(`http://127.0.0.1:3000/api/admin/receipts/${id}/image`, {
      headers: { cookie: `directora_session=${token}`, host: '127.0.0.1:3000' },
    }),
    { params: Promise.resolve({ id }) },
  );
  expect(image.status).toBe(200);
});