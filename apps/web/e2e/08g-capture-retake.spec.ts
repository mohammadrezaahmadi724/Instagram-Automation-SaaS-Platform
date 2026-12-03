import { expect, test } from '@playwright/test';
import path from 'node:path';
import { loginWithOtp } from './login';
import { promotePhoneToSuperAdmin } from './qa-helpers';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '08g-after');

test.describe('08g retake screenshots', () => {
  test('admin-totp-qr and footer-mobile-dark', async ({ page }, testInfo) => {
    const captureMode = (testInfo.config.metadata as { capture08g?: string }).capture08g;
    test.skip(captureMode !== 'after' && !process.env.CAPTURE_08G_AFTER);

    await page.setViewportSize({ width: 1440, height: 900 });
    const phone = await loginWithOtp(page);
    await promotePhoneToSuperAdmin(phone, undefined, { withTotp: false });
    await page.goto('/admin/security/totp', { waitUntil: 'commit', timeout: 120_000 });
    await page.locator('img[alt="QR کد Authenticator"]').waitFor({ state: 'visible', timeout: 120_000 });
    await page.screenshot({ path: path.join(outDir, 'admin-totp-qr-desktop-light.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('footer')).toBeVisible({ timeout: 60_000 });
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.screenshot({ path: path.join(outDir, 'footer-mobile-dark.png'), fullPage: true });
  });
});