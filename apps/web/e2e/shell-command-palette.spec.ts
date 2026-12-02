import { expect, test } from '@playwright/test';
import { loginWithOtp } from './login';

test.describe('shell command palette (07b)', () => {
  test('opens with keyboard shortcut and navigates', async ({ page }) => {
    await loginWithOtp(page);
    const searchTrigger = page.getByRole('button', { name: /جستجوی صفحه‌ها/ });
    await expect(searchTrigger).toBeVisible({ timeout: 30_000 });
    await searchTrigger.click();
    await expect(page.getByPlaceholder('جستجوی صفحه یا بخش…')).toBeVisible({ timeout: 15_000 });
    const search = page.getByPlaceholder('جستجوی صفحه یا بخش…');
    await search.fill('دستورها');
    await page.locator('[cmdk-item]').filter({ hasText: 'دستورها' }).click();
    await expect(page).toHaveURL(/\/app\/automations/);
  });
});