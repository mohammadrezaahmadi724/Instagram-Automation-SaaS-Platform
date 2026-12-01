import { guardAdmin } from '../../../../src/admin/http';
import { adminReadAuthMethods, adminUpdateAuthMethods } from '../../../../src/admin/auth-methods-service';
import { jsonError } from '../../../../src/auth/http';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const data = await adminReadAuthMethods();
  return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const result = await adminUpdateAuthMethods(guard.userId, await request.json().catch(() => null));
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({ methods: result.data });
}