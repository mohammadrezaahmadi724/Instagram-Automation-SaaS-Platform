import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

try {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  // optional .env for local e2e
}

/** Full e2e must not regen 07 parity assets from a stale shell CAPTURE_* export. */
const argv = process.argv.join(' ');
const parityCaptureOnly = argv.includes('07-capture-parity');
const homeCaptureOnly = /07f-capture-home/.test(argv);
const siteCmsCaptureOnly = /08b-capture-site-cms/.test(argv);
const supportCaptureOnly = /08c-capture-support/.test(argv);
const adminCrmCaptureOnly = /08d-capture-admin-crm/.test(argv);
const seoCaptureOnly = /08e-capture-seo/.test(argv);
const authCaptureOnly = /08f-capture-auth/.test(argv);
const trustCaptureOnly = /08g-capture-(trust|retake)/.test(argv);
if (homeCaptureOnly && !process.env.CAPTURE_07F_BEFORE) {
  process.env.CAPTURE_07F_AFTER = '1';
}
if (siteCmsCaptureOnly && !process.env.CAPTURE_08B_BEFORE) {
  process.env.CAPTURE_08B_AFTER = '1';
}
if (supportCaptureOnly && !process.env.CAPTURE_08C_BEFORE) {
  process.env.CAPTURE_08C_AFTER = '1';
}
if (adminCrmCaptureOnly && !process.env.CAPTURE_08D_BEFORE) {
  process.env.CAPTURE_08D_AFTER = '1';
}
if (seoCaptureOnly && !process.env.CAPTURE_08E_BEFORE) {
  process.env.CAPTURE_08E_AFTER = '1';
}
if (authCaptureOnly && !process.env.CAPTURE_08F_BEFORE) {
  process.env.CAPTURE_08F_AFTER = '1';
}
if (
  !parityCaptureOnly &&
  !homeCaptureOnly &&
  !siteCmsCaptureOnly &&
  !supportCaptureOnly &&
  !adminCrmCaptureOnly &&
  !seoCaptureOnly &&
  !authCaptureOnly
) {
  delete process.env.CAPTURE_07F_BEFORE;
  delete process.env.CAPTURE_07F_AFTER;
  delete process.env.CAPTURE_07_BEFORE;
  delete process.env.CAPTURE_07_AFTER;
  delete process.env.CAPTURE_META_PATH;
}

export default defineConfig({
  metadata: {
    capture07f: homeCaptureOnly ? 'after' : process.env.CAPTURE_07F_BEFORE ? 'before' : process.env.CAPTURE_07F_AFTER ? 'after' : '',
    capture08b: siteCmsCaptureOnly ? 'after' : process.env.CAPTURE_08B_BEFORE ? 'before' : process.env.CAPTURE_08B_AFTER ? 'after' : '',
    capture08c: supportCaptureOnly ? 'after' : process.env.CAPTURE_08C_BEFORE ? 'before' : process.env.CAPTURE_08C_AFTER ? 'after' : '',
    capture08d: adminCrmCaptureOnly ? 'after' : process.env.CAPTURE_08D_BEFORE ? 'before' : process.env.CAPTURE_08D_AFTER ? 'after' : '',
    capture08e: seoCaptureOnly ? 'after' : process.env.CAPTURE_08E_BEFORE ? 'before' : process.env.CAPTURE_08E_AFTER ? 'after' : '',
    capture08f: authCaptureOnly ? 'after' : process.env.CAPTURE_08F_BEFORE ? 'before' : process.env.CAPTURE_08F_AFTER ? 'after' : '',
    capture08g: trustCaptureOnly ? 'after' : process.env.CAPTURE_08G_BEFORE ? 'before' : process.env.CAPTURE_08G_AFTER ? 'after' : '',
  },
  testDir: './e2e',
  fullyParallel: false,
  timeout: 180_000,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:3000',
    ...devices['Desktop Chrome'],
  },
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
  },
  updateSnapshots: process.env.UPDATE_SNAPSHOTS === '1' ? 'all' : 'none',
  webServer: {
    command: 'node ../../scripts/e2e-server.mjs',
    url: 'http://127.0.0.1:3000/api/health',
    reuseExistingServer: false,
    timeout: 600_000,
    env: {
      ...process.env,
      E2E_USE_PROD_SERVER: process.env.E2E_USE_PROD_SERVER ?? '1',
      APP_ENV: 'staging',
      DESIGN_CATALOG: '1',
      SMS_PROVIDER: 'console',
      OTP_TEST_HELPER: '1',
      NEXT_PUBLIC_DISABLE_BFCACHE_GUARD: '1',
      AUTH_SECRET:
        process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16
          ? process.env.AUTH_SECRET
          : 'playwright-auth-secret',
      ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || '11'.repeat(32),
      ENCRYPTION_KEY_ID: process.env.ENCRYPTION_KEY_ID || 'v1',
      INSTAGRAM_API_MODE: 'mock',
      META_APP_SECRET: process.env.META_APP_SECRET || 'playwright-meta-app-secret',
      META_WEBHOOK_VERIFY_TOKEN:
        process.env.META_WEBHOOK_VERIFY_TOKEN || 'playwright-webhook-verify',
      GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || 'playwright-google-client',
      GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || 'playwright-google-secret',
    },
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});