import { expect, test } from '@playwright/test';
import path from 'node:path';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', 'font-after');

async function assertVazirmatnPreloadAndFamily(page: import('@playwright/test').Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const preload = page.locator('link[rel="preload"][as="font"]');
  await expect(preload.first()).toBeAttached();
  const href = (await preload.first().getAttribute('href')) ?? '';
  expect(href).toMatch(/\.woff2/i);
  const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(family.toLowerCase()).toMatch(/vazir/);
}

test.describe('font capture', () => {
  test('home and login with Vazirmatn', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await assertVazirmatnPreloadAndFamily(page);
    await page.screenshot({ path: path.join(outDir, 'home-desktop-light.png'), fullPage: true });

    await page.goto('/login', { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await assertVazirmatnPreloadAndFamily(page);
    await page.screenshot({ path: path.join(outDir, 'login-desktop-light.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await assertVazirmatnPreloadAndFamily(page);
    await page.screenshot({ path: path.join(outDir, 'home-mobile-light.png'), fullPage: true });

    await page.goto('/login', { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await assertVazirmatnPreloadAndFamily(page);
    await page.screenshot({ path: path.join(outDir, 'login-mobile-light.png'), fullPage: true });
  });
});