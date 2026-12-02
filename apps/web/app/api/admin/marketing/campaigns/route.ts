import { guardAdmin } from '../../../../../src/admin/http';
import { createCampaign, listCampaigns } from '../../../../../src/admin/marketing-service';
import { jsonError } from '../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const rows = await listCampaigns();
  if (!rows) return jsonError('داده در دسترس نیست', 500);
  return Response.json({ campaigns: rows });
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const result = await createCampaign(guard.userId, (await request.json().catch(() => null)) ?? {});
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { status: 201 });
}