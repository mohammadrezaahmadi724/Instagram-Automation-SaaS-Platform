import { z } from 'zod';
import { signupBodyError } from '../../../../src/auth/signup-body-error';
import { clientIp, jsonError, rejectCrossSite } from '../../../../src/auth/http';
import { signupWithEmail } from '../../../../src/auth/email-auth';

const bodySchema = z.object({
  displayName: z.string().min(2).max(80),
  email: z.string().min(3).max(254),
  password: z.string().min(10).max(128),
  onboardingOptIn: z.boolean().optional(),
  marketingOptIn: z.boolean().optional(),
  termsAccepted: z.literal(true),
});

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(signupBodyError(parsed.error.issues), 400);
  void clientIp(request);
  const result = await signupWithEmail({
    displayName: parsed.data.displayName,
    email: parsed.data.email,
    password: parsed.data.password,
    onboardingOptIn: parsed.data.onboardingOptIn === true,
    marketingOptIn: parsed.data.marketingOptIn === true,
  });
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}