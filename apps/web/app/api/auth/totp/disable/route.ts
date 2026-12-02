import { z } from 'zod';
import { requireCsrf } from '../../../../../src/auth/csrf';
import { rejectCrossSite, jsonError, readCookie } from '../../../../../src/auth/http';
import { loadSession } from '../../../../../src/auth/service';
import { totpDisable } from '../../../../../src/auth/totp-service';

const bodySchema = z.object({ code: z.string().min(6).max(16) });

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const csrfBlock = requireCsrf(request, token);
  if (csrfBlock) return csrfBlock;
  const session = await loadSession(token);
  if (!session) return jsonError('وارد نشده‌اید', 401);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('کد معتبر نیست', 400);
  const result = await totpDisable(session.userId, token, parsed.data.code);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}