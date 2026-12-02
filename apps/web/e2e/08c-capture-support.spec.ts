import { expect, test } from '@playwright/test';
import path from 'node:path';
import { promotePhoneToSuperAdmin } from './qa-helpers';
import { loginWithOtp } from './login';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '08c-after');

test.describe('08c support capture', () => {
  test('writes support-us and admin receipts screenshots', async ({ page }, testInfo) => {
    const captureMode = testInfo.config.metadata.capture08c;
    test.skip(captureMode !== 'after' && !process.env.CAPTURE_08C_AFTER);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/support-us');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'حمایت از سازنده' })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'support-us-desktop-light.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/support-us');
    await page.screenshot({ path: path.join(outDir, 'support-us-mobile-light.png'), fullPage: true });

    await page.setViewportSize({ width: 1440, height: 900 });
    const phone = await loginWithOtp(page);
    await promotePhoneToSuperAdmin(phone);
    await page.goto('/admin/receipts');
    await expect(page.getByRole('heading', { name: 'سفارش‌ها و فیش‌ها' })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'admin-receipts-desktop-light.png'), fullPage: true });
  });
});