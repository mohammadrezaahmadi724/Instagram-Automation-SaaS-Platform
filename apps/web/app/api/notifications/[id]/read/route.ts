import { jsonError, readCookie, rejectCrossSite } from '../../../../../src/auth/http';
import { currentProfile } from '../../../../../src/auth/service';
import { markNotificationRead } from '../../../../../src/notifications/in-app-service';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok) return jsonError('وارد نشده‌اید', 401);
  const { id } = await context.params;
  const ok = await markNotificationRead(profile.data.user.id, id);
  if (!ok) return jsonError('اعلان پیدا نشد', 404);
  return Response.json({ ok: true });
}