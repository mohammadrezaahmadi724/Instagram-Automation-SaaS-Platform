import { describe, expect, it } from 'vitest';
import {
  backupCodeMatches,
  buildOtpAuthUri,
  generateBackupCodes,
  generateTotpSecret,
  hashBackupCode,
  totpAt,
  verifyTotpCode,
} from '../src/totp.ts';

describe('totp', () => {
  it('generates RFC6238-compatible six-digit codes', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const at = 59_000 * 1000;
    expect(totpAt(secret, at, 0)).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, totpAt(secret, at, 0), 0, at)).toBe(true);
    expect(verifyTotpCode(secret, '000000', 0, at)).toBe(false);
  });

  it('accepts skew window', () => {
    const secret = generateTotpSecret();
    const at = Date.now();
    const next = totpAt(secret, at, 1);
    expect(verifyTotpCode(secret, next, 1, at)).toBe(true);
  });

  it('builds otpauth uri', () => {
    const uri = buildOtpAuthUri({ secret: 'ABC', account: 'user@example.com', issuer: 'Directora' });
    expect(uri.startsWith('otpauth://totp/')).toBe(true);
    expect(uri).toContain('secret=ABC');
  });

  it('hashes backup codes with pepper', () => {
    const pepper = 'test-pepper-min-16-ch';
    const [code] = generateBackupCodes(1);
    const hash = hashBackupCode(code, pepper);
    expect(backupCodeMatches(hash, code, pepper)).toBe(true);
    expect(backupCodeMatches(hash, 'ZZZZ-ZZZZ', pepper)).toBe(false);
  });
});