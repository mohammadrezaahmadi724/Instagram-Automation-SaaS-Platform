import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { loginWithOtp } from './login';
import { promotePhoneToSuperAdmin } from './qa-helpers';

function captureMode() {
  return process.env.CAPTURE_07_AFTER === '1' ? 'after' : 'before';
}

function captureRoot(mode: 'before' | 'after') {
  return path.join(
    process.cwd(),
    '..',
    '..',
    'docs',
    'screenshots',
    mode === 'after' ? '07-after' : '07-before',
  );
}

const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

const userRoutes = ['/app', '/app/instagram', '/app/automations'] as const;

const adminRoutes = (metaPath: string) =>
  ['/admin', '/admin/users', metaPath] as const;

function slug(routePath: string) {
  return routePath.replace(/^\//, '').replace(/\//g, '_');
}

async function applyTheme(page: import('@playwright/test').Page, theme: 'light' | 'dark') {
  const darkBtn = page.getByRole('button', { name: 'تیره' });
  const lightBtn = page.getByRole('button', { name: 'روشن' });
  if (theme === 'dark' && (await darkBtn.isVisible().catch(() => false))) {
    await darkBtn.click();
  }
  if (theme === 'light' && (await lightBtn.isVisible().catch(() => false))) {
    await lightBtn.click();
  }
}

test.describe('07 parity screenshots', () => {
  test('captures fixed panel routes', async ({ browser }) => {
    const enabled =
      process.env.CAPTURE_07_BEFORE === '1' || process.env.CAPTURE_07_AFTER === '1';
    test.skip(!enabled, 'Set CAPTURE_07_BEFORE=1 or CAPTURE_07_AFTER=1');
    test.setTimeout(900_000);

    const mode = captureMode();
    const root = captureRoot(mode);
    const metaPath =
      process.env.CAPTURE_META_PATH ??
      (mode === 'after' ? '/admin/integrations/meta' : '/admin/settings/meta');

    mkdirSync(root, { recursive: true });
    const index: string[] = [
      `# اسکرین‌شات ${mode === 'after' ? 'بعد' : 'قبل'} از فاز 07b`,
      '',
      '| page | viewport | theme | file |',
      '| --- | --- | --- | --- |',
      '| /app/contacts | — | — | **N/A** (مسیر در roadmap فاز ۶؛ بدون UI جعلی) |',
    ];

    for (const theme of ['light', 'dark'] as const) {
      const context = await browser.newContext({
        colorScheme: theme,
        viewport: { width: 1440, height: 900 },
      });
      const page = await context.newPage();
      await context.clearCookies();

      const phone = await loginWithOtp(page);
      await promotePhoneToSuperAdmin(phone);

      const capture = async (route: string, prefix: string) => {
        for (const size of viewports) {
          await page.setViewportSize({ width: size.width, height: size.height });
          await page.goto(route, { waitUntil: 'domcontentloaded', timeout: 120_000 });
          await Promise.race([
            page.getByTestId('app-topbar').waitFor({ state: 'visible', timeout: 45_000 }),
            page.locator('main, #content, h1').first().waitFor({ state: 'visible', timeout: 45_000 }),
          ]).catch(() => undefined);
          await applyTheme(page, theme);
          await page.waitForTimeout(400);
          const file = `${prefix}-${slug(route)}-${size.name}-${theme}.png`;
          await page.screenshot({ path: path.join(root, file), fullPage: true });
          index.push(`| ${route} | ${size.name} | ${theme} | ${file} |`);
        }
      };

      for (const route of userRoutes) {
        await capture(route, 'user');
      }

      for (const route of adminRoutes(metaPath)) {
        await capture(route, 'admin');
      }

      await context.close();
    }

    writeFileSync(path.join(root, 'INDEX.md'), index.join('\n'));
    expect(existsSync(path.join(root, 'INDEX.md'))).toBe(true);
  });
});