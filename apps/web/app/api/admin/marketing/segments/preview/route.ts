import { guardAdmin } from '../../../../../../src/admin/http';
import { previewSegmentAdmin } from '../../../../../../src/admin/marketing-service';
import { jsonError } from '../../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => ({}))) as { rules?: unknown; channel?: 'EMAIL' | 'SMS' };
  const result = await previewSegmentAdmin(body.rules, body.channel ?? 'EMAIL');
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}