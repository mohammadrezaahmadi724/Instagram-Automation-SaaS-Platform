import { z } from 'zod';
import { clientIp, jsonError, rejectCrossSite } from '../../../../../src/auth/http';
import { requestPasswordReset } from '../../../../../src/auth/email-auth';

const bodySchema = z.object({ email: z.string().min(3).max(254) });

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ sent: true, message: 'اگر این ایمیل ثبت شده باشد، لینک ارسال می‌شود' });
  }
  const result = await requestPasswordReset(parsed.data.email, clientIp(request));
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({
    sent: true,
    message: 'اگر این ایمیل ثبت شده باشد، لینک ارسال می‌شود',
  });
}