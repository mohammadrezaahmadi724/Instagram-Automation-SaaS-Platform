import { randomInt } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

async function otpHeaders(ip: string) {
  return {
    'content-type': 'application/json',
    'x-directora-test-ip': ip,
  };
}

/** UI login flow — for auth.spec and login page regression. */
export async function loginViaUi(page: Page) {
  await page.context().clearCookies();
  const phone = `0912${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
  const ip = `203.0.113.${randomInt(1, 200)}`;
  await page.route('**/api/auth/otp/**', async (route) => {
    await route.continue({
      headers: {
        ...route.request().headers(),
        'x-directora-test-ip': ip,
      },
    });
  });
  await page.goto('/login', { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await expect(page.getByPlaceholder('09123456789')).toBeVisible({ timeout: 60_000 });
  await page.getByPlaceholder('09123456789').fill(phone);
  await page.getByRole('button', { name: 'ارسال کد' }).click();
  await expect(page.getByLabel('کد شش‌رقمی')).toBeVisible();
  const helper = await page.request.get(
    `/api/auth/otp/test-code?phone=${encodeURIComponent(phone)}`,
  );
  expect(helper.status()).toBe(200);
  const payload = (await helper.json()) as { code: string };
  await page.getByLabel('کد شش‌رقمی').fill(payload.code);
  await page.getByRole('button', { name: 'ورود' }).click();
  await expect(page).toHaveURL(/\/app/, { timeout: 45_000 });
  return phone;
}

/** Fast API login — default for panel e2e. */
export async function loginWithOtp(page: Page, options?: { skipAppLanding?: boolean }) {
  await page.context().clearCookies();
  const phone = `0912${randomInt(0, 10_000_000).toString().padStart(7, '0')}`;
  const ip = `203.0.113.${randomInt(1, 200)}`;
  const headers = await otpHeaders(ip);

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

  if (options?.skipAppLanding) return phone;

  await page.goto('/app', { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await expect(page).toHaveURL(/\/app/, { timeout: 45_000 });
  await expect(page.getByTestId('app-topbar')).toBeAttached({ timeout: 60_000 });
  return phone;
}