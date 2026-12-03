import { createHash } from 'node:crypto';
import { generateTotpSecret, signUnsubscribeToken } from '@directora/core';
import { getPrisma } from '@directora/db';
import { encryptTotpSecret } from '../src/auth/totp-crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const ignoredConsole = [
  'Download the React DevTools',
  'favicon',
  'Failed to load resource',
  'has either width or height modified',
  'Switched to client rendering',
  'directora-logo.png',
  'DeprecationWarning',
];

export function watchPage(page: Page) {
  const consoleErrors: string[] = [];
  const badResponses: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (ignoredConsole.some((item) => text.includes(item))) return;
    consoleErrors.push(text);
  });

  page.on('response', (response) => {
    const url = response.url();
    if (!url.includes('127.0.0.1:3000')) return;
    const status = response.status();
    if (status >= 500) badResponses.push(`${status} ${url}`);
  });

  return {
    assertClean() {
      expect(consoleErrors, `console errors: ${consoleErrors.join('; ')}`).toEqual([]);
      expect(badResponses, `5xx: ${badResponses.join('; ')}`).toEqual([]);
    },
  };
}

export async function assertAxe(page: Page) {
  await page.waitForLoadState('load');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const results = await new AxeBuilder({ page }).analyze();
      const blocking = results.violations.filter(
        (item) => item.impact === 'serious' || item.impact === 'critical',
      );
      expect(blocking).toEqual([]);
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (attempt === 0 && message.includes('Execution context was destroyed')) {
        await page.waitForLoadState('load');
        continue;
      }
      throw error;
    }
  }
}

export async function assertRtl(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
}

export async function assertNoHorizontalScroll(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    path: location.pathname,
  }));
  const fits = metrics.scrollWidth <= metrics.clientWidth + 1;
  expect(
    fits,
    `horizontal overflow on ${metrics.path}: scrollWidth=${metrics.scrollWidth} clientWidth=${metrics.clientWidth}`,
  ).toBe(true);
}

export async function visitOk(page: Page, path: string) {
  const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBeLessThan(400);
  await page.waitForLoadState('load').catch(() => undefined);
}

export async function promotePhoneToSuperAdmin(
  rawPhone: string,
  sessionToken?: string,
  options?: { withTotp?: boolean },
) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL required for admin QA');
  if (!process.env.ENCRYPTION_KEY) process.env.ENCRYPTION_KEY = '11'.repeat(32);
  if (!process.env.ENCRYPTION_KEY_ID) process.env.ENCRYPTION_KEY_ID = 'v1';
  const db = getPrisma(url);
  const phoneE164 = `+98${rawPhone.slice(1)}`;
  const withTotp = options?.withTotp !== false;
  const now = new Date();
  const user = await db.user.update({
    where: { phoneE164 },
    data: withTotp
      ? (() => {
          const enc = encryptTotpSecret(generateTotpSecret());
          return {
            isSuperAdmin: true,
            totpSecretEnc: enc.ciphertext,
            totpSecretKeyId: enc.keyId,
            totpEnabledAt: now,
          };
        })()
      : {
          isSuperAdmin: true,
          totpSecretEnc: null,
          totpSecretKeyId: null,
          totpEnabledAt: null,
        },
  });
  await db.userTotpBackupCode.deleteMany({ where: { userId: user.id } });
  const sessionPatch = withTotp ? { totpVerifiedAt: now } : { totpVerifiedAt: null };
  if (sessionToken) {
    await db.session.updateMany({
      where: { userId: user.id, tokenHash: createHash('sha256').update(sessionToken).digest('hex') },
      data: sessionPatch,
    });
  } else {
    await db.session.updateMany({
      where: { userId: user.id, expiresAt: { gt: new Date() } },
      data: sessionPatch,
    });
  }
}

export function sampleUnsubscribePath() {
  const secret = process.env.AUTH_SECRET ?? 'playwright-auth-secret';
  const token = signUnsubscribeToken(
    { channel: 'EMAIL', purpose: 'MARKETING', email: 'qa@example.test' },
    secret.length >= 16 ? secret : 'playwright-auth-secret',
  );
  return `/unsubscribe/${encodeURIComponent(token)}`;
}

export async function ensureAutomationDetailPath(page: Page): Promise<string> {
  const connect = await page.request.post('/api/dev/instagram/connect-mock');
  expect(connect.status()).toBe(200);
  const me = await page.request.get('/api/auth/me');
  expect(me.status()).toBe(200);
  const profile = (await me.json()) as { workspace: { id: string } };
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  const account = await db.instagramAccount.findFirstOrThrow({
    where: { workspaceId: profile.workspace.id, status: 'ACTIVE' },
  });
  const created = await page.request.post('/api/automations', {
    data: {
      name: 'QA crawl rule',
      instagramAccountId: account.id,
      triggerType: 'POST_COMMENT',
      mediaScope: 'ALL',
      matchType: 'CONTAINS',
      keywords: ['qa'],
      replyText: 'تست',
      buttons: [],
      sendPrivateReply: true,
      cooldownSeconds: 120,
    },
  });
  expect(created.status()).toBe(201);
  const body = (await created.json()) as { id: string };
  return `/app/automations/${body.id}`;
}