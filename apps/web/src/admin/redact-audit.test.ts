import { describe, expect, it } from 'vitest';
import { redactForAudit } from './redact-audit';

describe('redactForAudit', () => {
  it('masks suspicious keys', () => {
    const value = redactForAudit({ before: { apiKey: 'secret' }, after: { token: 'x' } });
    expect(value).toEqual({ before: { apiKey: '[redacted]' }, after: { token: '[redacted]' } });
  });
});