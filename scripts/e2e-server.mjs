import { execSync, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = path.join(root, 'apps', 'web');

try {
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  // The Playwright env already carries the test fallbacks.
}

process.env.INSTAGRAM_API_MODE = 'mock';
if (!process.env.META_APP_SECRET) process.env.META_APP_SECRET = 'playwright-meta-app-secret';
if (!process.env.META_WEBHOOK_VERIFY_TOKEN) {
  process.env.META_WEBHOOK_VERIFY_TOKEN = 'playwright-webhook-verify';
}
if (!process.env.ENCRYPTION_KEY) process.env.ENCRYPTION_KEY = '11'.repeat(32);
if (!process.env.ENCRYPTION_KEY_ID) process.env.ENCRYPTION_KEY_ID = 'v1';

const useProd = process.env.E2E_USE_PROD_SERVER !== '0';

function start(command, cwd = root, env = process.env) {
  return spawn(command, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env,
  });
}

const nextRuntimeEnv = {
  ...process.env,
  NODE_ENV: 'production',
  APP_ENV: 'staging',
  SMS_PROVIDER: 'console',
  OTP_TEST_HELPER: '1',
  INSTAGRAM_API_MODE: process.env.INSTAGRAM_API_MODE || 'mock',
};

/** Worker must not run with NODE_ENV=production + mock (resolveInstagramMode rejects). */
const workerEnv = {
  ...process.env,
  NODE_ENV: 'development',
  INSTAGRAM_API_MODE: process.env.INSTAGRAM_API_MODE || 'mock',
};

if (useProd) {
  console.log('e2e-server: prisma generate + next build (E2E_USE_PROD_SERVER)');
  execSync('pnpm --filter @directora/db exec prisma generate', {
    cwd: root,
    stdio: 'inherit',
    env: nextRuntimeEnv,
  });
  execSync('pnpm exec next build', { cwd: web, stdio: 'inherit', env: nextRuntimeEnv });
}

const worker = start('pnpm --filter @directora/worker exec tsx src/index.ts', root, workerEnv);
const next = useProd
  ? start('pnpm exec next start --port 3000', web, nextRuntimeEnv)
  : start('pnpm exec next dev --port 3000', web, process.env);

function stop() {
  worker.kill();
  next.kill();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
worker.on('exit', (code) => {
  if (code) console.error('e2e worker exited');
});
next.on('exit', (code) => {
  stop();
  process.exit(code ?? 1);
});