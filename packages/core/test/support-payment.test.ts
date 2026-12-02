import { describe, expect, it } from 'vitest';
import {
  normalizeSupportAmountRial,
  normalizeSupportPaidAt,
  normalizeSupporterIdentity,
} from '../src/support-payment.ts';

describe('support payment', () => {
  const settings = {
    suggestedAmountsRial: ['500000', '1000000'],
    customAmountEnabled: true,
    minAmountRial: '100000',
    maxAmountRial: '2000000',
  };

  it('accepts suggested and bounded custom amounts', () => {
    expect(normalizeSupportAmountRial('500000', settings)).toEqual({
      ok: true,
      amountRial: 500_000n,
    });
    expect(normalizeSupportAmountRial('1500000', settings)).toEqual({
      ok: true,
      amountRial: 1_500_000n,
    });
    expect(normalizeSupportAmountRial('99', settings).ok).toBe(false);
  });

  it('rejects custom amount when disabled', () => {
    const onlySuggested = { ...settings, customAmountEnabled: false };
    expect(normalizeSupportAmountRial('1500000', onlySuggested).ok).toBe(false);
  });

  it('validates paidAt and supporter identity', () => {
    const paid = normalizeSupportPaidAt(new Date().toISOString().slice(0, 10));
    expect(paid.ok).toBe(true);
    expect(normalizeSupportPaidAt('not-a-date').ok).toBe(false);
    expect(normalizeSupporterIdentity({ anonymous: true }).ok).toBe(true);
    expect(normalizeSupporterIdentity({ displayName: 'مamal' }).ok).toBe(true);
  });
});