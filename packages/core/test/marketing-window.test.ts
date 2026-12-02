import { describe, expect, it } from 'vitest';
import { isWithinSmsMarketingWindow } from '../src/marketing-window';

describe('marketing-window', () => {
  it('respects 09:00-21:00 Tehran boundaries', () => {
    // 2026-01-15 05:30 UTC = 09:00 Tehran
    const atStart = new Date('2026-01-15T05:30:00.000Z');
    expect(isWithinSmsMarketingWindow(atStart)).toBe(true);
  });

  it('rejects outside window', () => {
  const night = new Date('2026-01-15T18:00:00.000Z'); // 21:30 Tehran
    expect(isWithinSmsMarketingWindow(night)).toBe(false);
  });
});