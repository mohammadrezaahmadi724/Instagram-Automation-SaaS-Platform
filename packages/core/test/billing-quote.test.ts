import { describe, expect, it } from 'vitest';
import { checkoutAmountRial, prorateCreditRial } from '../src/billing-quote.js';

describe('billing-quote', () => {
  it('prorate scales with days left', () => {
    const endsAt = new Date('2026-12-31T00:00:00Z');
    const now = new Date('2026-12-16T00:00:00Z');
    const credit = prorateCreditRial({
      planPriceRial: 3_000_000n,
      durationDays: 30,
      endsAt,
      now,
    });
    expect(credit).toBe(1_500_000n);
  });

  it('checkout subtracts prorate and promo', () => {
    const amount = checkoutAmountRial({
      planPriceRial: 10_000_000n,
      prorateCreditRial: 2_000_000n,
      percentOff: 10,
    });
    expect(amount).toBe(7_200_000n);
  });
});