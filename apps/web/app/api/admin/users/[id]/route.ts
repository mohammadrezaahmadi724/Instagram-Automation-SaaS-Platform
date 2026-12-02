import { parseAcquisitionChannel } from '@directora/core';
import { guardAdmin } from '../../../../../src/admin/http';
import {
  getAdminUserDetail,
  setUserAcquisitionChannel,
  setUserActive,
  setUserAdminNote,
} from '../../../../../src/admin/service';
import { jsonError } from '../../../../../src/auth/http';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const data = await getAdminUserDetail(id);
  if (!data) return jsonError('کاربر پیدا نشد', 404);
  return Response.json(data);
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    isActive?: boolean;
    adminInternalNote?: string | null;
    acquisitionChannel?: string | null;
  } | null;
  if (!body) return jsonError('بدنهٔ درخواست نامعتبر است', 400);

  if ('acquisitionChannel' in body) {
  const channel =
    body.acquisitionChannel === null || body.acquisitionChannel === ''
      ? null
      : parseAcquisitionChannel(body.acquisitionChannel);
  if (body.acquisitionChannel !== null && body.acquisitionChannel !== '' && !channel) {
    return jsonError('کانال جذب نامعتبر است', 400);
  }
  const result = await setUserAcquisitionChannel(guard.userId, id, channel);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
  }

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