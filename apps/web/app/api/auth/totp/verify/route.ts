import { z } from 'zod';
import { requireCsrf } from '../../../../../src/auth/csrf';
import { clientIp, rejectCrossSite, jsonError, readCookie } from '../../../../../src/auth/http';
import { loadSession } from '../../../../../src/auth/service';
import { totpVerifySession } from '../../../../../src/auth/totp-service';

const bodySchema = z.object({ code: z.string().min(6).max(32) });

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const csrfBlock = requireCsrf(request, token);
  if (csrfBlock) return csrfBlock;
  const session = await loadSession(token);
  if (!session) return jsonError('وارد نشده‌اید', 401);
  if (!session.user.totpEnabledAt) return jsonError('احراز دومرحله‌ای فعال نیست', 400);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('کد معتبر نیست', 400);
  const result = await totpVerifySession(session.userId, token, parsed.data.code, {
    ip: clientIp(request),
  });
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}