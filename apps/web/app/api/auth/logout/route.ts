import { requireCsrf } from '../../../../src/auth/csrf';
import { clearSessionCookie, readCookie } from '../../../../src/auth/http';
import { revokeSession } from '../../../../src/auth/service';

export async function POST(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  const blocked = requireCsrf(request, token);
  if (blocked) return blocked;
  if (token) await revokeSession(token).catch(() => undefined);
  const response = Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  response.headers.append('set-cookie', clearSessionCookie());
  return response;
}