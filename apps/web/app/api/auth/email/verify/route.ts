import { z } from 'zod';
import { jsonError, rejectCrossSite } from '../../../../../src/auth/http';
import { verifyEmailWithToken } from '../../../../../src/auth/email-auth';

const bodySchema = z.object({ token: z.string().min(10).max(200) });

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('تأیید ممکن نشد', 400);
  const result = await verifyEmailWithToken(parsed.data.token);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({ ok: true });
}