import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { loginWithOtp } from './login';
import { QA_ROUTES, routesForRole } from './qa-routes';
import {
  assertAxe,
  assertNoHorizontalScroll,
  assertRtl,
  ensureAutomationDetailPath,
  promotePhoneToSuperAdmin,
  sampleUnsubscribePath,
  visitOk,
  watchPage,
} from './qa-helpers';

const viewports = [
  { width: 320, height: 700 },
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
] as const;

function resolvePath(template: string, extras: { rulePath?: string }) {
  if (template.includes('__TOKEN__')) return sampleUnsubscribePath();
  if (template.includes('__RULE_ID__') && extras.rulePath) return extras.rulePath;
  return template;
}

test.describe('QA crawl (06e)', () => {
  test.setTimeout(600_000);

  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('guest routes: RTL, axe, no 5xx', async ({ page, context }) => {
    await context.clearCookies();
    const guard = watchPage(page);
    for (const route of routesForRole('guest')) {
      const target = resolvePath(route.path, {});
      await visitOk(page, target);
      await assertRtl(page);
      await assertAxe(page);
      await page.setViewportSize({ width: 375, height: 812 });
      await assertNoHorizontalScroll(page);
    }
    guard.assertClean();
  });

  test('user panel routes', async ({ page }) => {
    const guard = watchPage(page);
    await loginWithOtp(page);
    const rulePath = await ensureAutomationDetailPath(page);

    for (const route of routesForRole('user')) {
      const target = resolvePath(route.path, { rulePath });
      await visitOk(page, target);
      await assertRtl(page);
      await assertAxe(page);
      for (const vp of viewports) {
        await page.setViewportSize(vp);
        await assertNoHorizontalScroll(page);
      }
    }

    await page.goto('/admin');
    await expect(page.getByText('اجازه ورود به پنل مدیریت را ندارید')).toBeVisible();
    guard.assertClean();
  });

  test('admin routes', async ({ page }) => {
    const guard = watchPage(page);
    const phone = await loginWithOtp(page);
    await promotePhoneToSuperAdmin(phone);

    for (const route of routesForRole('admin')) {
      await visitOk(page, route.path);
      await assertRtl(page);
      await assertAxe(page);
      await page.setViewportSize({ width: 1440, height: 900 });
      await assertNoHorizontalScroll(page);
    }
    guard.assertClean();
  });

  test('writes QA route manifest', async () => {
    const lines = ['| گروه | مسیر | نقش | وضعیت | یادداشت |', '| --- | --- | --- | --- | --- |'];
    for (const route of QA_ROUTES) {
      lines.push(
        `| ${route.group} | ${route.path} | ${route.role} | ${route.status === 'implemented' ? '✅' : '⏳'} | ${route.note ?? ''} |`,
      );
    }
    const out = path.join(process.cwd(), 'test-results', 'qa-route-manifest.md');
    writeFileSync(out, lines.join('\n'), 'utf8');
    expect(QA_ROUTES.length).toBeGreaterThan(20);
  });
});