import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { csrfTokenForSession, requireCsrf, sessionTokenHash } from './csrf';

describe('csrf', () => {
  it('builds stable token from session cookie', () => {
    process.env.AUTH_SECRET = 'integration-auth-secret';
    const token = 'session-cookie-value';
    const value = csrfTokenForSession(token);
    expect(value).toBeTruthy();
    expect(value).toBe(
      createHmac('sha256', 'integration-auth-secret').update(sessionTokenHash(token)).digest('hex'),
    );
  });

  it('rejects missing csrf header', () => {
    process.env.AUTH_SECRET = 'integration-auth-secret';
    const token = 'abc';
    const request = new Request('http://127.0.0.1:3000/api/auth/logout', {
      method: 'POST',
      headers: {
        host: '127.0.0.1:3000',
        'sec-fetch-site': 'same-origin',
      },
    });
    const blocked = requireCsrf(request, token);
    expect(blocked?.status).toBe(403);
  });
});