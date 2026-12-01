import { readCookie } from '../../../../src/auth/http';
import { listSessionsForUser, loadSession } from '../../../../src/auth/service';
import { userAgentLabel } from '../../../../src/auth/user-agent-label';
import { formatJalali } from '@directora/core';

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
  const rows = await listSessionsForUser(session.userId, token);
  return Response.json(
    {
      sessions: rows.map((row) => ({
        id: row.id,
        device: userAgentLabel(row.userAgent),
        createdAt: row.createdAt,
        createdAtFa: formatJalali(new Date(row.createdAt)),
        isCurrent: row.isCurrent,
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
