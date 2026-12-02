import { guardAdmin } from '../../../../../src/admin/http';
import { createSegment, listSegments } from '../../../../../src/admin/marketing-service';
import { jsonError } from '../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const rows = await listSegments();
  if (!rows) return jsonError('داده در دسترس نیست', 500);
  return Response.json({ segments: rows });
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => null)) ?? {};
  const result = await createSegment(guard.userId, body);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { status: 201 });
}