import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const installScript = path.join(root, 'scripts', 'install-systemd.sh');
const logrotate = path.join(root, 'deploy', 'logrotate', 'directora');
const bashOnPath = process.platform !== 'win32';

describe('deploy infra files', () => {
  it('logrotate uses copytruncate without systemctl reload', () => {
    const body = fs.readFileSync(logrotate, 'utf8');
    expect(body).toContain('copytruncate');
    expect(body).not.toContain('systemctl reload');
    expect(body).not.toContain('sharedscripts');
  });

  it.skipIf(!bashOnPath)('install-systemd.sh is valid bash and chowns directora home', () => {
    execFileSync('bash', ['-n', installScript]);
    const body = fs.readFileSync(installScript, 'utf8');
    expect(body).toContain('chown directora:directora "$DIRECTORA_HOME"');
    expect(body).not.toMatch(/chown root:root "\$DIRECTORA_HOME"/);
  });
});