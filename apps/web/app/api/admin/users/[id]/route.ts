import { guardAdmin } from '../../../../../src/admin/http';
import { setUserActive, setUserAdminNote } from '../../../../../src/admin/service';
import { jsonError } from '../../../../../src/auth/http';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    isActive?: boolean;
    adminInternalNote?: string | null;
  } | null;
  if (!body) return jsonError('بدنهٔ درخواست نامعتبر است', 400);

  if ('adminInternalNote' in body) {
    const note =
      body.adminInternalNote === null
        ? null
        : typeof body.adminInternalNote === 'string'
          ? body.adminInternalNote
          : null;
    if (body.adminInternalNote !== null && typeof body.adminInternalNote !== 'string') {
      return jsonError('یادداشت نامعتبر است', 400);
    }
    const result = await setUserAdminNote(guard.userId, id, note);
    if (!result.ok) return jsonError(result.error, result.status);
    return Response.json(result.data);
  }

  if (typeof body.isActive === 'boolean') {
    const result = await setUserActive(guard.userId, id, body.isActive);
    if (!result.ok) return jsonError(result.error, result.status);
    return Response.json(result.data);
  }

  return jsonError('وضعیت کاربر معتبر نیست', 400);
}