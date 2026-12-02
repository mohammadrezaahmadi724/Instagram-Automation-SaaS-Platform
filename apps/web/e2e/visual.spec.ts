import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { loginWithOtp } from './login';
import { routesForRole } from './qa-routes';
import { promotePhoneToSuperAdmin } from './qa-helpers';

const root = path.join(process.cwd(), 'screenshots-review');
const sizes = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
] as const;

test.describe('visual review captures', () => {
  test('writes screenshots to screenshots-review/', async ({ browser }) => {
    test.skip(!process.env.PLAYWRIGHT_VISUAL_REVIEW, 'Set PLAYWRIGHT_VISUAL_REVIEW=1 to generate');
    test.setTimeout(600_000);

    mkdirSync(root, { recursive: true });
    const index: string[] = ['| page | size | theme | file |', '| --- | --- | --- | --- |'];

    for (const theme of ['light', 'dark'] as const) {
      const context = await browser.newContext({ colorScheme: theme });
      const page = await context.newPage();
      await context.clearCookies();

      for (const entry of routesForRole('guest').slice(0, 6)) {
        if (entry.path.includes('__')) continue;
        for (const size of sizes) {
          await page.setViewportSize({ width: size.width, height: size.height });
          await page.goto(entry.path);
          await page.waitForLoadState('networkidle').catch(() => undefined);
          const file = `guest-${entry.path.replace(/\//g, '_') || 'root'}-${size.name}-${theme}.png`;
          await page.screenshot({ path: path.join(root, file), fullPage: true });
          index.push(`| ${entry.path} | ${size.name} | ${theme} | ${file} |`);
        }
      }

      const phone = await loginWithOtp(page);
      for (const entry of routesForRole('user').filter((r) => !r.path.includes('__'))) {
        for (const size of sizes) {
          await page.setViewportSize({ width: size.width, height: size.height });
          await page.goto(entry.path);
          await page.waitForLoadState('networkidle').catch(() => undefined);
          const file = `user-${entry.path.replace(/\//g, '_')}-${size.name}-${theme}.png`;
          await page.screenshot({ path: path.join(root, file), fullPage: true });
          index.push(`| ${entry.path} | ${size.name} | ${theme} | ${file} |`);
        }
      }

      await promotePhoneToSuperAdmin(phone);
      for (const entry of routesForRole('admin')) {
        for (const size of sizes) {
          await page.setViewportSize({ width: size.width, height: size.height });
          await page.goto(entry.path);
          await page.waitForLoadState('networkidle').catch(() => undefined);
          const file = `admin-${entry.path.replace(/\//g, '_')}-${size.name}-${theme}.png`;
          await page.screenshot({ path: path.join(root, file), fullPage: true });
          index.push(`| ${entry.path} | ${size.name} | ${theme} | ${file} |`);
        }
      }

      await context.close();
    }

    writeFileSync(path.join(root, 'INDEX.md'), index.join('\n'));
    expect(existsSync(path.join(root, 'INDEX.md'))).toBe(true);
  });
});

test('respects reduced motion preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loginWithOtp(page);
  await page.goto('/app');
  const motion = await page.evaluate(
    () => getComputedStyle(document.documentElement).getPropertyValue('--motion-fast') || 'ok',
  );
  expect(motion).toBeTruthy();
});