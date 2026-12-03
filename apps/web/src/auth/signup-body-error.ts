import type { z } from 'zod';

export const signupGenericError = 'ثبت‌نام با این اطلاعات ممکن نیست';
export const passwordLengthPolicy = 'رمز عبور باید بین ۱۰ و ۱۲۸ نویسه باشد';

export function signupBodyError(issues: z.core.$ZodIssue[]) {
  const shortPassword = issues.some(
    (issue) =>
      issue.code === 'too_small' &&
      issue.path.length === 1 &&
      issue.path[0] === 'password' &&
      'minimum' in issue &&
      issue.minimum === 10,
  );
  if (shortPassword) return passwordLengthPolicy;
  return signupGenericError;
}