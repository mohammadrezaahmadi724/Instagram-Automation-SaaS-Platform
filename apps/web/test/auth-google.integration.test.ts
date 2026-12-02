import { randomInt } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { invalidateAuthMethodsCache } from '../src/auth/auth-methods';
import { completeGoogleOAuth, startGoogleOAuth } from '../src/auth/google-oauth';

const originalFetch = globalThis.fetch;

beforeAll(async () => {
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
    throw new Error('DATABASE_URL and REDIS_URL required');
  }
  process.env.GOOGLE_CLIENT_ID = 'test-google-client';
  process.env.GOOGLE_CLIENT_SECRET = 'test-google-secret';
  process.env.APP_URL = 'http://127.0.0.1:3000';
  if (!process.env.AUTH_SECRET) process.env.AUTH_SECRET = 'integration-auth-secret';
  const db = getPrisma(process.env.DATABASE_URL ?? '');
  await db.systemSetting.upsert({
    where: { key: 'auth.methods' },
    create: {
      key: 'auth.methods',
      valueJson: {
        phoneOtp: { enabled: true },
        emailPassword: { enabled: false, signupEnabled: false, requireEmailVerification: true },
        emailOtp: { enabled: false },
        magicLink: { enabled: false },
        googleOAuth: { enabled: true },
      },
    },
    update: {
      valueJson: {
        phoneOtp: { enabled: true },
        emailPassword: { enabled: false, signupEnabled: false, requireEmailVerification: true },
        emailOtp: { enabled: false },
        magicLink: { enabled: false },
        googleOAuth: { enabled: true },
      },
    },
  });
  invalidateAuthMethodsCache();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

test('google oauth start returns authorize url when enabled', async () => {
  const started = await startGoogleOAuth({ mode: 'login', callback: '/app' });
  expect(started.ok).toBe(true);
  if (!started.ok) return;
  expect(started.data.url).toContain('accounts.google.com');
  expect(started.data.url).toContain('code_challenge');
});

test('google callback creates user with mocked tokeninfo', async () => {
  const started = await startGoogleOAuth({ mode: 'login', callback: '/app' });
  expect(started.ok).toBe(true);
  if (!started.ok) return;
  const state = new URL(started.data.url).searchParams.get('state');
  expect(state).toBeTruthy();

  const nonce = new URL(started.data.url).searchParams.get('nonce') ?? '';
  const email = `google${randomInt(1000, 9999)}@example.com`;
  const sub = `sub-${randomInt(1, 1_000_000)}`;
  const jwtPayload = Buffer.from(
    JSON.stringify({ nonce, aud: process.env.GOOGLE_CLIENT_ID }),
    'utf8',
  ).toString('base64url');
  const idToken = `e30.${jwtPayload}.e30`;
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.startsWith('https://oauth2.googleapis.com/tokeninfo')) {
      return new Response(
        JSON.stringify({
          aud: process.env.GOOGLE_CLIENT_ID,
          email,
          email_verified: true,
          sub,
        }),
        { status: 200 },
      );
    }
    if (url === 'https://oauth2.googleapis.com/token') {
      return new Response(JSON.stringify({ id_token: idToken }), { status: 200 });
    }
    return originalFetch(input);
  }) as typeof fetch;

  const result = await completeGoogleOAuth('mock-code', state!, { ip: '127.0.0.1' });
  expect(result.ok, result.ok ? '' : (result as { error: string }).error).toBe(true);
  if (!result.ok) return;
  expect(result.data.token.length).toBeGreaterThan(10);
});