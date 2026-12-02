import { jsonError, readCookie, rejectCrossSite } from '../../../src/auth/http';
import { currentProfile } from '../../../src/auth/service';
import { createContact, listContacts } from '../../../src/contacts/service';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams.entries());
  const result = await listContacts(profile.data.workspace.id, params);
  return Response.json({
    contacts: result.rows,
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    withPhone: result.withPhone,
  });
}

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  try {
    const row = await createContact(profile.data.workspace.id, await request.json());
    return Response.json({ contact: row }, { status: 201 });
  } catch {
    return jsonError('اطلاعات مخاطب معتبر نیست', 400);
  }
}