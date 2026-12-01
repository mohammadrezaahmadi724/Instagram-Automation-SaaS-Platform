import { afterEach, describe, expect, it } from 'vitest';
import { clearSessionCookie, clientIp, sessionCookie } from './http';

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

describe('session cookies', () => {
  it('clears cookie with the same attributes as session cookie', () => {
    const session = sessionCookie('token-value', 3600);
    const cleared = clearSessionCookie();
    for (const key of ['HttpOnly', 'SameSite=Lax', 'Path=/']) {
      expect(session).toContain(key);
      expect(cleared).toContain(key);
    }
    expect(cleared).toContain('Max-Age=0');
    expect(cleared).toContain('directora_session=');
  });
});