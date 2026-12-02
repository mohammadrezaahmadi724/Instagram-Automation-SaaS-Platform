import { jsonError, readCookie } from '../../../../../src/auth/http';
import { loadSession } from '../../../../../src/auth/service';
import { totpStatus } from '../../../../../src/auth/totp-service';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  const session = token ? await loadSession(token) : null;
  if (!session) return jsonError('وارد نشده‌اید', 401);
  const status = await totpStatus(session.userId);
  if (!status) return jsonError('کاربر یافت نشد', 404);
  return Response.json(status, { headers: { 'Cache-Control': 'no-store' } });
}