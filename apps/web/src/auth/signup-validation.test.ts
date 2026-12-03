import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { passwordLengthPolicy, signupBodyError, signupGenericError } from './signup-body-error.js';

const bodySchema = z.object({
  displayName: z.string().min(2).max(80),
  email: z.string().min(3).max(254),
  password: z.string().min(10).max(128),
  onboardingOptIn: z.boolean().optional(),
  marketingOptIn: z.boolean().optional(),
  termsAccepted: z.literal(true),
});

describe('signupBodyError', () => {
  it('returns password policy text for short password', () => {
    const parsed = bodySchema.safeParse({
      displayName: 'علی',
      email: 'a@example.com',
      password: 'short',
      termsAccepted: true,
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(signupBodyError(parsed.error.issues)).toBe(passwordLengthPolicy);
  });

  it('returns generic message for other validation failures', () => {
    const parsed = bodySchema.safeParse({
      displayName: 'x',
      email: 'bad',
      password: 'abcdefghij',
      termsAccepted: true,
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    expect(signupBodyError(parsed.error.issues)).toBe(signupGenericError);
  });
});