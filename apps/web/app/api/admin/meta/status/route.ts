import { guardAdmin } from '../../../../../src/admin/http';
import { readMetaAdminStatus } from '../../../../../src/admin/meta-service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  return Response.json(await readMetaAdminStatus(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}