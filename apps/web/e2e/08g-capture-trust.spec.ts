import { getPrisma } from '@directora/db';
import { expect, test } from '@playwright/test';
import path from 'node:path';
import { loginWithOtp } from './login';
import { promotePhoneToSuperAdmin } from './qa-helpers';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '08g-after');

async function snap(page: import('@playwright/test').Page, name: string) {
  await page.screenshot({ path: path.join(outDir, name), fullPage: true });
}

test.describe('08g trust and public pages capture', () => {
  test('footer, pages, admin panels, totp qr', async ({ page }, testInfo) => {
    const captureMode = (testInfo.config.metadata as { capture08g?: string }).capture08g;
    test.skip(captureMode !== 'after' && !process.env.CAPTURE_08G_AFTER);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeVisible();
    await snap(page, 'footer-desktop-light.png');
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await snap(page, 'footer-desktop-dark.png');
    await page.evaluate(() => document.documentElement.classList.remove('dark'));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await snap(page, 'footer-mobile-light.png');
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await snap(page, 'footer-mobile-dark.png');
    await page.evaluate(() => document.documentElement.classList.remove('dark'));

    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of ['/about', '/contact', '/refund-policy'] as const) {
      await page.goto(route);
      await snap(page, `${route.replace(/\//g, '')}-desktop-light.png`);
    }

    const phone = await loginWithOtp(page);
    await promotePhoneToSuperAdmin(phone);
    await page.goto('/admin/settings/business');
    await expect(page.getByRole('heading', { name: 'اطلاعات کسب‌وکار' })).toBeVisible();
    await snap(page, 'admin-business-desktop-light.png');
    await page.goto('/admin/settings/trust-badges');
    await expect(page.getByRole('heading', { name: 'نمادهای اعتماد' })).toBeVisible();
    await snap(page, 'admin-trust-badges-desktop-light.png');
    const db = getPrisma(process.env.DATABASE_URL ?? '');
    const phoneE164 = `+98${phone.slice(1)}`;
    const cleared = await db.user.update({
      where: { phoneE164 },
      data: {
        totpSecretEnc: null,
        totpSecretKeyId: null,
        totpEnabledAt: null,
      },
    });
    await db.userTotpBackupCode.deleteMany({ where: { userId: cleared.id } });
    await page.goto('/admin/security/totp');
    await expect(page.getByRole('heading', { name: 'فعال‌سازی Authenticator' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator('img[alt="QR کد Authenticator"]')).toBeVisible({ timeout: 15_000 });
    await snap(page, 'admin-totp-qr-desktop-light.png');
  });
});