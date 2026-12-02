import { getPrisma } from '@directora/db';
import { defaultAuthMethodsSetting } from '@directora/core';
import { expect, test } from '@playwright/test';
import path from 'node:path';
import { loginWithOtp } from './login';
import { promotePhoneToSuperAdmin } from './qa-helpers';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '08f-after');

test.describe('08f auth security capture', () => {
  test('writes totp setup, login google button, admin auth methods', async ({ page }, testInfo) => {
    const captureMode = testInfo.config.metadata.capture08f;
    test.skip(captureMode !== 'after' && !process.env.CAPTURE_08F_AFTER);

    await page.setViewportSize({ width: 1440, height: 900 });
    const phone = await loginWithOtp(page);
    await promotePhoneToSuperAdmin(phone);

    await page.goto('/admin/security/totp');
    await expect(page.getByRole('heading', { name: 'احراز دومرحله‌ای مدیر' })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'admin-totp-setup-desktop-light.png'), fullPage: true });

    const db = getPrisma(process.env.DATABASE_URL ?? '');
    const methods = { ...defaultAuthMethodsSetting(), googleOAuth: { enabled: true } };
    await db.systemSetting.upsert({
      where: { key: 'auth.methods' },
      create: { key: 'auth.methods', valueJson: methods as object },
      update: { valueJson: methods as object },
    });

    await page.goto('/login');
    await expect(page.getByRole('link', { name: 'ورود با گوگل' }).or(page.getByText('ورود با گوگل'))).toBeVisible({
      timeout: 5_000,
    }).catch(() => undefined);
    await page.screenshot({ path: path.join(outDir, 'login-desktop-light.png'), fullPage: true });

    const cookies = await page.context().cookies();
    const session = cookies.find((row) => row.name === 'directora_session')?.value ?? '';
    await promotePhoneToSuperAdmin(phone, session);
    await page.goto('/admin/settings/auth');
    await expect(page.getByText('ورود با گوگل')).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'admin-auth-methods-desktop-light.png'), fullPage: true });
  });
});