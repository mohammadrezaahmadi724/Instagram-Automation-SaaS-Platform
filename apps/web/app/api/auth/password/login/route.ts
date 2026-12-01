import { z } from 'zod';
import { clientIp, jsonError, rejectCrossSite, sessionCookie } from '../../../../../src/auth/http';
import { loginWithPassword } from '../../../../../src/auth/email-auth';

const bodySchema = z.object({
  email: z.string().min(3).max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('ایمیل یا رمز عبور درست نیست', 401);
  const ua = request.headers.get('user-agent');
  const result = await loginWithPassword(parsed.data.email, parsed.data.password, {
    ip: clientIp(request),
    ...(ua ? { userAgent: ua } : {}),
  });
  if (!result.ok) return jsonError(result.error, result.status);
  const response = Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  response.headers.append('set-cookie', sessionCookie(result.data.token, result.data.maxAge));
  return response;
}