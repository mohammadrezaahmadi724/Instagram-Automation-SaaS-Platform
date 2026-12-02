import { guardAdmin } from '../../../../../src/admin/http';
import { adminListFeatureLandings, adminSaveFeatureLanding } from '../../../../../src/blog/service';
import { jsonError } from '../../../../../src/auth/http';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const features = await adminListFeatureLandings();
  return Response.json({ features });
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError('بدنه نامعتبر', 400);
  const result = await adminSaveFeatureLanding(guard.userId, null, body);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { status: 201 });
}