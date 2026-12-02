import { guardAdmin } from '../../../../../../src/admin/http';
import { testMetaGraphConnection } from '../../../../../../src/integrations/meta-integration-service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const result = await testMetaGraphConnection(guard.userId);
  return Response.json(result, { status: result.ok ? 200 : 422 });
}