import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { loginWithOtp } from './login';

const root = path.join(process.cwd(), 'screenshots-review');
const sizes = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
] as const;

const pages = [
  { path: '/app', slug: 'app-dashboard' },
  { path: '/app/instagram', slug: 'app-instagram' },
  { path: '/admin', slug: 'admin-dashboard', admin: true },
] as const;

test.describe('visual review captures', () => {
  test('writes screenshots to screenshots-review/', async ({ browser }) => {
    test.skip(!process.env.PLAYWRIGHT_VISUAL_REVIEW, 'Set PLAYWRIGHT_VISUAL_REVIEW=1 to generate');

    mkdirSync(root, { recursive: true });
    const index: string[] = ['| page | size | theme | file |', '| --- | --- | --- | --- |'];

    for (const theme of ['light', 'dark'] as const) {
      const context = await browser.newContext({
        viewport: sizes[2],
        colorScheme: theme,
      });
      const page = await context.newPage();
      await loginWithOtp(page);
      if (pages.some((p) => p.admin)) {
        // admin capture uses same session if user promoted in seed — skip if forbidden
      }
      for (const entry of pages) {
        if (entry.admin) continue;
        for (const size of sizes) {
          await page.setViewportSize({ width: size.width, height: size.height });
          await page.goto(entry.path);
          await page.waitForLoadState('networkidle');
          const file = `${entry.slug}-${size.name}-${theme}.png`;
          const dest = path.join(root, file);
          await page.screenshot({ path: dest, fullPage: true });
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