import { describe, expect, it } from 'vitest';
import { signUnsubscribeToken, verifyUnsubscribeToken } from '../src/unsubscribe-token';

describe('unsubscribe-token', () => {
  it('round-trips signature', () => {
    const secret = 'test-secret-with-enough-length';
    const token = signUnsubscribeToken(
      { userId: 'u1', email: 'a@example.com', channel: 'EMAIL', purpose: 'MARKETING' },
      secret,
    );
    const parsed = verifyUnsubscribeToken(token, secret);
    expect(parsed?.email).toBe('a@example.com');
  });

  it('rejects tampered token', () => {
    const secret = 'test-secret-with-enough-length';
    const token = signUnsubscribeToken(
      { email: 'a@example.com', channel: 'EMAIL', purpose: 'MARKETING' },
      secret,
    );
    expect(verifyUnsubscribeToken(`${token}x`, secret)).toBeNull();
  });
});