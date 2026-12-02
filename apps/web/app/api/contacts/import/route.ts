import { jsonError, readCookie, rejectCrossSite } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';
import { importContactsCsv } from '../../../../src/contacts/service';

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const body = (await request.json().catch(() => null)) as { csv?: string } | null;
  if (!body?.csv?.trim()) return jsonError('فایل CSV خالی است', 400);
  const created = await importContactsCsv(profile.data.workspace.id, body.csv);
  return Response.json({ created });
}