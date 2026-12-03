import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

try {
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  /* optional */
}

export default defineConfig({
  testDir: './e2e',
  timeout: 300_000,
  workers: 1,
  fullyParallel: false,
  use: {
    baseURL: 'http://127.0.0.1:3000',
    ...devices['Desktop Chrome'],
  },
  projects: [{ name: 'chromium', testMatch: /directora-prod-perf\.spec\.ts/ }],
  webServer: {
    command: 'node ../../scripts/e2e-server.mjs',
    url: 'http://127.0.0.1:3000/api/health',
    reuseExistingServer: false,
    timeout: 600_000,
    env: {
      ...process.env,
      E2E_USE_PROD_SERVER: '1',
      APP_ENV: 'staging',
      SMS_PROVIDER: 'console',
      OTP_TEST_HELPER: '1',
      AUTH_SECRET: process.env.AUTH_SECRET?.length >= 16 ? process.env.AUTH_SECRET : 'playwright-auth-secret',
      ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || '11'.repeat(32),
      ENCRYPTION_KEY_ID: process.env.ENCRYPTION_KEY_ID || 'v1',
      META_APP_SECRET: process.env.META_APP_SECRET || 'playwright-meta-app-secret',
    },
  },
});