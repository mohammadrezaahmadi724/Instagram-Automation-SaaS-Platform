import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { loginWithOtp } from './login';
import { routesForRole } from './qa-routes';
import { promotePhoneToSuperAdmin } from './qa-helpers';

const root = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '07-before');

const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

function slug(routePath: string) {
  return routePath.replace(/^\//, '').replace(/\//g, '_') || 'home';
}

function captureRoutes(role: 'guest' | 'user' | 'admin') {
  return routesForRole(role).filter(
    (r) => r.status === 'implemented' && !r.path.includes('__') && !r.path.includes('['),
  );
}

test.describe('07-before screenshots (pre shell overhaul)', () => {
  test('captures implemented panel routes', async ({ browser }) => {
    test.skip(process.env.CAPTURE_07_BEFORE !== '1', 'Set CAPTURE_07_BEFORE=1');
    test.setTimeout(900_000);

    mkdirSync(root, { recursive: true });
    const index: string[] = [
      '# اسکرین‌شات قبل از فاز 07b',
      '',
      '| page | viewport | theme | file |',
      '| --- | --- | --- | --- |',
    ];

    for (const theme of ['light', 'dark'] as const) {
      const context = await browser.newContext({ colorScheme: theme });
      const page = await context.newPage();
      await context.clearCookies();

      for (const route of captureRoutes('guest')) {
        for (const size of viewports) {
          await page.setViewportSize({ width: size.width, height: size.height });
          await page.goto(route.path);
          await page.waitForLoadState('networkidle').catch(() => undefined);
          const file = `guest-${slug(route.path)}-${size.name}-${theme}.png`;
          await page.screenshot({ path: path.join(root, file), fullPage: true });
          index.push(`| ${route.path} | ${size.name} | ${theme} | ${file} |`);
        }
      }

      const phone = await loginWithOtp(page);
      for (const route of captureRoutes('user')) {
        for (const size of viewports) {
          await page.setViewportSize({ width: size.width, height: size.height });
          await page.goto(route.path);
          await page.waitForLoadState('networkidle').catch(() => undefined);
          const file = `user-${slug(route.path)}-${size.name}-${theme}.png`;
          await page.screenshot({ path: path.join(root, file), fullPage: true });
          index.push(`| ${route.path} | ${size.name} | ${theme} | ${file} |`);
        }
      }

      await promotePhoneToSuperAdmin(phone);
      for (const route of captureRoutes('admin')) {
        for (const size of viewports) {
          await page.setViewportSize({ width: size.width, height: size.height });
          await page.goto(route.path);
          await page.waitForLoadState('networkidle').catch(() => undefined);
          const file = `admin-${slug(route.path)}-${size.name}-${theme}.png`;
          await page.screenshot({ path: path.join(root, file), fullPage: true });
          index.push(`| ${route.path} | ${size.name} | ${theme} | ${file} |`);
        }
      }

      await context.close();
    }

    writeFileSync(path.join(root, 'INDEX.md'), index.join('\n'));
    expect(existsSync(path.join(root, 'INDEX.md'))).toBe(true);
  });
});