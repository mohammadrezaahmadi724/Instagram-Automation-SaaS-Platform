import { describe, expect, it } from 'vitest';
import { passwordPolicyError } from '../src/password-policy.js';

describe('passwordPolicyError', () => {
  it('rejects short and common passwords', () => {
    expect(passwordPolicyError('short1')).toBeTruthy();
    expect(passwordPolicyError('password123')).toBeTruthy();
  });

  it('accepts a strong password', () => {
    expect(passwordPolicyError('k9#mP2xLq7!vN')).toBeNull();
  });

  it('rejects password equal to email', () => {
    expect(passwordPolicyError('same@example.com', { email: 'same@example.com' })).toBeTruthy();
  });
});