import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  commonPasswordsBlocklistPath,
  passwordPolicyError,
} from '../src/password-policy.js';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('commonPasswordsBlocklistPath', () => {
  it('resolves beside compiled password-policy module', () => {
    expect(existsSync(commonPasswordsBlocklistPath())).toBe(true);
  });

  it('dist/data copy exists for production layout', () => {
    expect(existsSync(path.join(pkgRoot, 'dist/data/common-passwords.txt'))).toBe(true);
  });
});

describe('passwordPolicyError', () => {
  it('rejects short and common passwords', () => {
    expect(passwordPolicyError('short1')).toBeTruthy();
    expect(passwordPolicyError('password123')).toBeTruthy();
  });

  it('accepts a strong password', () => {
    expect(passwordPolicyError('k9#mP2xLq7!vN')).toBeNull();
  });

  it('rejects password equal to email', () => {
    expect(passwordPolicyError('same@example.com', { email: 'same@example.com' })).toBeTruthy();
  });
});