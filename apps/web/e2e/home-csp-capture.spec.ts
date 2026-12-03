import { expect, test } from '@playwright/test';
import path from 'node:path';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', 'csp-after');

function trackCspReportFailures(page: import('@playwright/test').Page) {
  const failed: string[] = [];
  page.on('requestfailed', (req) => {
    if (req.url().includes('/api/csp-report')) {
      failed.push(req.failure()?.errorText ?? 'failed');
    }
  });
  return failed;
}

async function setTheme(page: import('@playwright/test').Page, theme: 'light' | 'dark') {
  await page.evaluate((value) => {
    localStorage.setItem('theme', value);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(value);
  }, theme);
}

async function captureHome(
  page: import('@playwright/test').Page,
  fileName: string,
  theme: 'light' | 'dark',
  viewport: { width: number; height: number },
) {
  const failed = trackCspReportFailures(page);
  await page.setViewportSize(viewport);
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await setTheme(page, theme);
  await page.waitForLoadState('networkidle', { timeout: 60_000 });
  expect(failed, `csp-report failures: ${failed.join(', ')}`).toEqual([]);
  await page.screenshot({ path: path.join(outDir, fileName), fullPage: true });
}

test.describe('home csp capture', () => {
  test('no failed csp-report on home light/dark desktop and mobile', async ({ page }) => {
    await captureHome(page, 'home-desktop-light.png', 'light', { width: 1440, height: 900 });
    await captureHome(page, 'home-desktop-dark.png', 'dark', { width: 1440, height: 900 });
    await captureHome(page, 'home-mobile-light.png', 'light', { width: 390, height: 844 });
    await captureHome(page, 'home-mobile-dark.png', 'dark', { width: 390, height: 844 });
  });
});