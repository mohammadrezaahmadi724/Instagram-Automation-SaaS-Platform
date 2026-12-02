import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { promotePhoneToSuperAdmin } from './qa-helpers';
import { loginWithOtp } from './login';

const outDir = path.join(process.cwd(), '..', '..', 'docs', 'screenshots', '08e-after');

test.describe('08e seo capture', () => {
  test('writes blog, article preview and admin blog', async ({ page, request }, testInfo) => {
    const captureMode = testInfo.config.metadata.capture08e;
    test.skip(captureMode !== 'after' && !process.env.CAPTURE_08E_AFTER);

    const robots = await request.get('/robots.txt');
    const sitemap = await request.get('/sitemap.xml');
    expect(robots.ok()).toBeTruthy();
    expect(sitemap.ok()).toBeTruthy();
    const robotsBody = await robots.text();
    const sitemapBody = await sitemap.text();
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'robots.txt'), robotsBody, 'utf8');
    fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapBody, 'utf8');
    await testInfo.attach('robots.txt', { body: robotsBody, contentType: 'text/plain' });
    await testInfo.attach('sitemap.xml', { body: sitemapBody, contentType: 'application/xml' });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/blog');
    await expect(page.getByRole('heading', { name: 'وبلاگ' })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'blog-index-desktop-light.png'), fullPage: true });

    const phone = await loginWithOtp(page);
    await promotePhoneToSuperAdmin(phone);
    await page.goto('/blog/instagram-auto-dm-draft?preview=1');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'blog-article-preview-desktop-light.png'), fullPage: true });

    await page.goto('/admin/site/blog');
    await expect(page.getByRole('heading', { name: 'وبلاگ سایت' })).toBeVisible();
    await page.screenshot({ path: path.join(outDir, 'admin-blog-desktop-light.png'), fullPage: true });
  });
});