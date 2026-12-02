import { jsonError, readCookie, rejectCrossSite } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';
import { roleAtLeast } from '../../../../src/auth/roles';
import { listIceBreakers, replaceIceBreakers } from '../../../../src/contacts/ice-breakers';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const rows = await listIceBreakers(profile.data.workspace.id);
  return Response.json({
    questions: rows.map((r) => ({ id: r.id, question: r.question })),
    limit: 4,
    mode: process.env.INSTAGRAM_API_MODE ?? 'mock',
  });
}

export async function PUT(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  if (!roleAtLeast(profile.data.workspace.role, 'AGENT')) {
    return jsonError('دسترسی کافی نیست', 403);
  }
  try {
    const result = await replaceIceBreakers(profile.data.workspace.id, await request.json());
    return Response.json({
      questions: result.rows.map((r) => ({ id: r.id, question: r.question })),
      metaSync: result.sync,
    });
  } catch {
    return jsonError('حداکثر ۴ سوال Ice Breaker مجاز است', 400);
  }
}