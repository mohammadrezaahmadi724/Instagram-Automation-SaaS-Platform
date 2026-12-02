import { jsonError, readCookie } from '../../../src/auth/http';
import { currentProfile } from '../../../src/auth/service';
import { listNotifications, notificationSummary } from '../../../src/notifications/in-app-service';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok) return jsonError('وارد نشده‌اید', 401);
  const url = new URL(request.url);
  if (url.searchParams.get('summary') === '1') {
    const summary = await notificationSummary(profile.data.user.id);
    return Response.json(summary);
  }
  const items = await listNotifications(
    profile.data.user.id,
    profile.data.workspace?.id ?? null,
  );
  return Response.json({ items });
}