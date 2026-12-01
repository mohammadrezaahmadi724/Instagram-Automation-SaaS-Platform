import { requireCsrf } from '../../../../../src/auth/csrf';
import { clearSessionCookie, readCookie } from '../../../../../src/auth/http';
import { deleteSessionForUser, loadSession } from '../../../../../src/auth/service';

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  const blocked = requireCsrf(request, token);
  if (blocked) return blocked;
  const session = token ? await loadSession(token) : null;
  if (!session) {
    return Response.json({ error: 'وارد نشده‌اید' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const { id } = await context.params;
  const result = await deleteSessionForUser(session.userId, id, token ?? '');
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
  }
  const headers: HeadersInit = { 'Cache-Control': 'no-store' };
  if (result.data.wasCurrent) {
    const response = Response.json({ ok: true, signedOut: true }, { headers });
    response.headers.append('set-cookie', clearSessionCookie());
    return response;
  }
  return Response.json({ ok: true, signedOut: false }, { headers });
}