import { describe, expect, it } from 'vitest';
import { periodTrend } from '../src/period-trend';

describe('periodTrend', () => {
  it('returns null when both periods are zero', () => {
    expect(periodTrend(0, 0)).toBeNull();
  });

  it('computes direction and percent delta', () => {
    expect(periodTrend(120, 100)?.direction).toBe('up');
    expect(periodTrend(80, 100)?.direction).toBe('down');
    expect(periodTrend(50, 50)?.direction).toBe('flat');
  });
});