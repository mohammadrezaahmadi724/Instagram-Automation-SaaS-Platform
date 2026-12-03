import { guardAdmin } from '../../../../src/admin/http';
import { jsonError } from '../../../../src/auth/http';
import { listContactMessages, setContactMessageStatus } from '../../../../src/contact/contact-service';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
  const data = await listContactMessages(page);
  if (!data) return jsonError('داده در دسترس نیست', 500);
  return Response.json(data);
}

export async function PATCH(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => null)) as { id?: string; status?: string } | null;
  if (!body?.id || (body.status !== 'NEW' && body.status !== 'ANSWERED')) {
    return jsonError('درخواست نامعتبر است', 400);
  }
  const result = await setContactMessageStatus(body.id, body.status);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}