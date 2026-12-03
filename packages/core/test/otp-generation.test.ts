import { randomInt } from 'node:crypto';
import { describe, expect, it } from 'vitest';

describe('OTP generation range', () => {
  it('stays in 100000-999999 without leading-zero loss', () => {
    for (let i = 0; i < 200; i += 1) {
      const code = randomInt(100_000, 1_000_000).toString();
      expect(code).toMatch(/^\d{6}$/);
      expect(Number(code)).toBeGreaterThanOrEqual(100_000);
    }
  });
});