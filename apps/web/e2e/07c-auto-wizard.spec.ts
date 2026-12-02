import { expect, test } from '@playwright/test';
import { loginWithOtp } from './login';

test('07c auto wizard and quick create modal', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await loginWithOtp(page);
  await page.goto('/app/instagram');
  await page.getByRole('button', { name: 'اتصال پیج آزمایشی (فقط محیط توسعه)' }).click();
  await expect(page.getByText('@directora_demo')).toBeVisible({ timeout: 30_000 });

  await page.getByTestId('quick-create-trigger').click();
  await expect(page.getByRole('dialog')).toContainText('چه دستوری می‌سازید؟');
  await page.getByRole('link', { name: /پاسخ خودکار/ }).click();
  await expect(page).toHaveURL(/kind=auto/);
  await expect(page.getByTestId('auto-wizard-phone-preview')).toBeVisible();

  await page.getByRole('button', { name: 'مرحله بعد' }).click();
  await page.getByLabel('متن پاسخ').fill('تست ویزارد 07c');
  await page.getByRole('button', { name: 'فعال‌سازی دستور' }).click();
  await expect(page).toHaveURL(/\/app\/automations/);
  await expect(page.getByText('تست ویزارد 07c').first()).toBeVisible();

  await page.screenshot({
    path: '../../docs/screenshots/07c-after/user-automations_new-kind_auto-desktop-light.png',
    fullPage: true,
  });
});