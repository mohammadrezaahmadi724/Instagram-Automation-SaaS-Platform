import { expect, test } from '@playwright/test';
import path from 'node:path';

const outDir = process.env.CAPTURE_07F_BEFORE
  ? path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '07f-before')
  : path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '07f-after');

const sizes = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

async function setTheme(page: import('@playwright/test').Page, theme: 'light' | 'dark') {
  const label = theme === 'dark' ? 'تیره' : 'روشن';
  await page.getByRole('button', { name: label }).click();
  await page.waitForTimeout(200);
}

async function capture(page: import('@playwright/test').Page, theme: 'light' | 'dark', size: (typeof sizes)[number]) {
  await page.setViewportSize({ width: size.width, height: size.height });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await setTheme(page, theme);
  await expect(page.locator('#hero')).toBeVisible();
  await page.screenshot({
    path: path.join(outDir, `home-${size.name}-${theme}.png`),
    fullPage: true,
  });
}

test.describe('07f home landing capture', () => {
  test('writes home screenshots', async ({ page }) => {
    for (const size of sizes) {
      await capture(page, 'light', size);
      await capture(page, 'dark', size);
    }
  });
});