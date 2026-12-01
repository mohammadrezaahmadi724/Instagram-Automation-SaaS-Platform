import { requireCsrf } from '../../../../src/auth/csrf';
import { clearSessionCookie, readCookie } from '../../../../src/auth/http';
import { loadSession, revokeAllSessionsForUser } from '../../../../src/auth/service';

export async function POST(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  const blocked = requireCsrf(request, token);
  if (blocked) return blocked;
  const session = token ? await loadSession(token) : null;
  if (!session) {
    return Response.json({ error: 'وارد نشده‌اید' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  await revokeAllSessionsForUser(session.userId);
  // AuditLog in 06a; no user-identifying data in logs.
  console.info('auth.logout_all');
  const response = Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  response.headers.append('set-cookie', clearSessionCookie());
  return response;
}