import { requireCsrf } from '../../../../../src/auth/csrf';
import { rejectCrossSite, jsonError, readCookie } from '../../../../../src/auth/http';
import { loadSession } from '../../../../../src/auth/service';
import { totpSetup } from '../../../../../src/auth/totp-service';

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const csrfBlock = requireCsrf(request, token);
  if (csrfBlock) return csrfBlock;
  const session = await loadSession(token);
  if (!session) return jsonError('وارد نشده‌اید', 401);
  const account =
    session.user.email ??
    session.user.phoneE164 ??
  session.user.displayName ??
    session.user.id;
  const result = await totpSetup(session.userId, account);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } });
}