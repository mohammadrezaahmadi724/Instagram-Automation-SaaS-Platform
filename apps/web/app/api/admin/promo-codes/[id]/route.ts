import { guardAdmin } from '../../../../../src/admin/http';
import { setPromoActive } from '../../../../../src/admin/promo-service';
import { jsonError } from '../../../../../src/auth/http';

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => ({}))) as { isActive?: boolean };
  if (typeof body.isActive !== 'boolean') return jsonError('وضعیت نامعتبر است', 400);
  const { id } = await context.params;
  const result = await setPromoActive(id, body.isActive);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({ ok: true });
}