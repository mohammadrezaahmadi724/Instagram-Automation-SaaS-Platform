import { jsonError, readCookie, rejectCrossSite } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';
import { updateContact } from '../../../../src/contacts/service';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const { id } = await context.params;
  try {
    const row = await updateContact(profile.data.workspace.id, id, await request.json());
    if (!row) return jsonError('مخاطب پیدا نشد', 404);
    return Response.json({ contact: row });
  } catch {
    return jsonError('اطلاعات معتبر نیست', 400);
  }
}