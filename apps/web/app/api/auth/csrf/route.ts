import { csrfTokenForSession } from '../../../../src/auth/csrf';
import { readCookie } from '../../../../src/auth/http';
import { loadSession } from '../../../../src/auth/service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) {
    return Response.json({ error: 'وارد نشده‌اید' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const session = await loadSession(token);
  if (!session) {
    return Response.json({ error: 'وارد نشده‌اید' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const value = csrfTokenForSession(token);
  if (!value) {
    return Response.json(
      { error: 'ورود موقتاً در دسترس نیست' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  return Response.json({ token: value }, { headers: { 'Cache-Control': 'no-store' } });
}