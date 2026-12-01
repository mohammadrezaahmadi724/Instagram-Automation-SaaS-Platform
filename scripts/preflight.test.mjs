import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const preflight = path.join(root, 'scripts', 'preflight.sh');
const goodEnv = `APP_URL=http://127.0.0.1:3000
APP_ENV=staging
DATABASE_URL=postgresql://u:p@127.0.0.1:55432/db
REDIS_URL=redis://127.0.0.1:6379
AUTH_SECRET=${'a'.repeat(32)}
ENCRYPTION_KEY=${'b'.repeat(32)}
`;

let tmpDir;

afterEach(() => {
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  tmpDir = undefined;
});

function run(envBody, skipConnect = true) {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'directora-preflight-'));
  const envFile = path.join(tmpDir, '.env');
  fs.writeFileSync(envFile, envBody, 'utf8');
  return execFileSync('bash', [preflight], {
    cwd: root,
    env: { ...process.env, DIRECTORA_ENV_FILE: envFile, PREFLIGHT_SKIP_CONNECT: skipConnect ? '1' : '0' },
    encoding: 'utf8',
  });
}

const bashOnPath = process.platform !== 'win32';

describe.skipIf(!bashOnPath)('preflight.sh', () => {
  it('accepts a valid env file', () => {
    const out = run(goodEnv);
    expect(out).toContain('preflight: env file ok');
  });

  it('rejects REPLACE_ placeholders', () => {
    expect(() =>
      run(
        goodEnv.replace('AUTH_SECRET=', 'AUTH_SECRET=REPLACE_ME\nAUTH_SECRET='),
      ),
    ).toThrow();
  });

  it('rejects duplicate keys', () => {
    expect(() => run(`${goodEnv}APP_URL=http://other/`)).toThrow(/duplicate/i);
  });

  it('rejects equal AUTH and ENCRYPTION keys', () => {
    const key = 'c'.repeat(32);
    expect(() =>
      run(goodEnv.replace(`AUTH_SECRET=${'a'.repeat(32)}`, `AUTH_SECRET=${key}`).replace(
        `ENCRYPTION_KEY=${'b'.repeat(32)}`,
        `ENCRYPTION_KEY=${key}`,
      )),
    ).toThrow();
  });
});