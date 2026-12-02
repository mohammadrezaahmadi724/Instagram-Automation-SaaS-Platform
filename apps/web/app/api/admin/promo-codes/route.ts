import { createPromoCode, listPromoCodes } from '../../../../src/admin/promo-service';
import { guardAdmin } from '../../../../src/admin/http';
import { jsonError } from '../../../../src/auth/http';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const rows = await listPromoCodes();
  if (!rows) return jsonError('داده در دسترس نیست', 500);
  return Response.json({ codes: rows });
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const result = await createPromoCode(await request.json());
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { status: 201 });
}