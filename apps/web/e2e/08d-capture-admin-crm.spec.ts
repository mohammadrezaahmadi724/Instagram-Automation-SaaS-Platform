import { expect, test } from '@playwright/test';
import path from 'node:path';
import { promotePhoneToSuperAdmin } from './qa-helpers';
import { loginWithOtp } from './login';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '08d-after');

test.describe('08d admin crm capture', () => {
  test('writes users list, detail and receipts', async ({ page }, testInfo) => {
    const captureMode = testInfo.config.metadata.capture08d;
    test.skip(captureMode !== 'after' && !process.env.CAPTURE_08D_AFTER);

    await page.setViewportSize({ width: 1440, height: 900 });
    const phone = await loginWithOtp(page);
    await promotePhoneToSuperAdmin(phone);

    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: 'کاربران و فضاها' })).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('row').nth(1)).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: path.join(outDir, 'admin-users-desktop-light.png'), fullPage: true });

    const detailLink = page.getByRole('button', { name: 'جزئیات' }).first();
    await expect(detailLink).toBeVisible();
    await detailLink.click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'admin-user-detail-desktop-light.png'), fullPage: true });

    await page.goto('/admin/receipts');
    await expect(page.getByRole('heading', { name: 'سفارش‌ها و فیش‌ها' })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'admin-receipts-desktop-light.png'), fullPage: true });
  });
});