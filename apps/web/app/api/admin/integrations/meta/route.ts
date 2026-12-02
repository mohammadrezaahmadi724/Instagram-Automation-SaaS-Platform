import { guardAdmin } from '../../../../../src/admin/http';
import {
  readMetaIntegrationAdminDto,
  saveMetaIntegrationFields,
} from '../../../../../src/integrations/meta-integration-service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const body = await readMetaIntegrationAdminDto();
  return Response.json(body, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: 'بدنهٔ نامعتبر' }, { status: 400 });
  }
  const result = await saveMetaIntegrationFields(guard.userId, json);
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  const body = await readMetaIntegrationAdminDto();
  return Response.json(body);
}