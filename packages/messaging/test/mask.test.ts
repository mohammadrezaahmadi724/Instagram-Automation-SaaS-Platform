import { describe, expect, it } from 'vitest';
import { maskPhoneE164 } from '../src/mask-phone';

describe('maskPhoneE164', () => {
  it('masks iran numbers', () => {
    expect(maskPhoneE164('+989121234567')).toBe('0912***4567');
  });
});