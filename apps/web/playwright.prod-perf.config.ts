import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(pkgRoot, '../../docs/perf');

export default defineConfig({
  testDir: './e2e',
  timeout: 600_000,
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: process.env.PERF_BASE_URL ?? 'https://directora.ir',
    ...devices['Desktop Chrome'],
    locale: 'fa-IR',
    ignoreHTTPSErrors: false,
    trace: 'off',
  },
  projects: [{ name: 'chromium', testMatch: /directora-prod-perf\.spec\.ts/ }],
  outputDir: path.join(outDir, 'playwright-artifacts'),
});