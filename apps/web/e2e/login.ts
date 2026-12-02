import { randomInt } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

export async function loginWithOtp(page: Page) {
  await page.context().clearCookies();
  const phone = `0912${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
  const ip = `203.0.113.${randomInt(1, 200)}`;
  const headers = {
    'content-type': 'application/json',
    'x-directora-test-ip': ip,
  };

  const requestOtp = await page.request.post('/api/auth/otp/request', {
    data: { phone },
    headers,
  });
  if (!requestOtp.ok()) {
    const detail = await requestOtp.text();
    throw new Error(`OTP request failed (${requestOtp.status()}): ${detail}`);
  }

  const helper = await page.request.get(
    `/api/auth/otp/test-code?phone=${encodeURIComponent(phone)}`,
  );
  expect(helper.status()).toBe(200);
  const payload = (await helper.json()) as { code: string };

  const verify = await page.request.post('/api/auth/otp/verify', {
    data: { phone, code: payload.code },
    headers,
  });
  expect(verify.ok()).toBeTruthy();

  await page.goto('/app', { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await expect(page.getByTestId('app-topbar')).toBeVisible({ timeout: 60_000 });
  await expect(page).toHaveURL(/\/app/, { timeout: 45_000 });
  return phone;
}