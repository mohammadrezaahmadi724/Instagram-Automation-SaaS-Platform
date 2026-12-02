import { expect, test } from '@playwright/test';
import path from 'node:path';

const outDir = process.env.CAPTURE_07F_AFTER
  ? path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '07f-after')
  : path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '07f-before');

const sizes = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

async function capture(page: import('@playwright/test').Page, theme: 'light' | 'dark', size: (typeof sizes)[number]) {
  await page.setViewportSize({ width: size.width, height: size.height });
  if (theme === 'dark') {
    await page.getByRole('button', { name: 'تیره' }).click();
  }
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#hero')).toBeVisible();
  await page.screenshot({
    path: path.join(outDir, `home-${size.name}-${theme}.png`),
    fullPage: true,
  });
}

test.describe('07f home landing capture', () => {
  test('writes home screenshots', async ({ page }) => {
    test.skip(!process.env.CAPTURE_07F_BEFORE && !process.env.CAPTURE_07F_AFTER, 'Set CAPTURE_07F_BEFORE or CAPTURE_07F_AFTER');
    for (const size of sizes) {
      await capture(page, 'light', size);
      await capture(page, 'dark', size);
    }
  });
});