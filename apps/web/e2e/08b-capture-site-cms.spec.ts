import { expect, test } from '@playwright/test';
import path from 'node:path';
import { promotePhoneToSuperAdmin } from './qa-helpers';
import { loginWithOtp } from './login';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '08b-after');

async function loginAdmin(page: import('@playwright/test').Page) {
  const phone = await loginWithOtp(page);
  await promotePhoneToSuperAdmin(phone);
  await page.goto('/admin/site/header');
  await expect(page.getByRole('heading', { name: 'هدر و منوی سایت' })).toBeVisible();
}

test.describe('08b site cms capture', () => {
  test('writes admin header and home cms screenshots', async ({ page }, testInfo) => {
    const captureMode = testInfo.config.metadata.capture08b;
    test.skip(captureMode !== 'after' && !process.env.CAPTURE_08B_AFTER);

    await page.setViewportSize({ width: 1440, height: 900 });
    await loginAdmin(page);
    await page.screenshot({ path: path.join(outDir, 'admin-site-header-desktop-light.png'), fullPage: true });

    await page.goto('/admin/site/home');
    await expect(page.getByRole('heading', { name: 'صفحه اصلی سایت' })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'admin-site-home-desktop-light.png'), fullPage: true });
  });
});