import { jsonError, readCookie, rejectCrossSite } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';
import { markAllNotificationsRead } from '../../../../src/notifications/in-app-service';

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok) return jsonError('وارد نشده‌اید', 401);
  const count = await markAllNotificationsRead(profile.data.user.id);
  return Response.json({ count });
}