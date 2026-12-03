import { describe, expect, it } from 'vitest';
import { buildPatternParams, truncateSmsVar } from '../src/sms-pattern-params';

describe('truncateSmsVar', () => {
  it('truncates beyond 25 chars', () => {
    expect(truncateSmsVar('a'.repeat(30))).toHaveLength(25);
    expect(truncateSmsVar('a'.repeat(30)).endsWith('…')).toBe(true);
  });
});

describe('buildPatternParams', () => {
  it('maps vars to provider params', () => {
    const params = buildPatternParams(
      { code: '123456', plan: 'حرفه‌ای' },
      { code: { param: 'code', type: 'number' }, plan: { param: 'plan', type: 'string' } },
    );
    expect(params).toEqual([
      { name: 'code', value: '123456', type: 'number' },
      { name: 'plan', value: 'حرفه‌ای', type: 'string' },
    ]);
  });
});