import { afterEach, describe, expect, it } from 'vitest';
import { clientIp } from './http';

const prev = { ...process.env };

afterEach(() => {
  process.env = { ...prev };
});

describe('clientIp', () => {
  it('prefers x-forwarded-for', () => {
    const request = new Request('http://example/api', {
      headers: { 'x-forwarded-for': '203.0.113.50, 10.0.0.1' },
    });
    expect(clientIp(request)).toBe('203.0.113.50');
  });

  it('falls back to x-real-ip', () => {
    const request = new Request('http://example/api', {
      headers: { 'x-real-ip': '198.51.100.2' },
    });
    expect(clientIp(request)).toBe('198.51.100.2');
  });

  it('uses local when no proxy headers', () => {
    expect(clientIp(new Request('http://example/api'))).toBe('local');
  });
});