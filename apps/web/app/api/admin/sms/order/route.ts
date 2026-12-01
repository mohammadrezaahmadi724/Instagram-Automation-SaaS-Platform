import { guardAdmin } from '../../../../../src/admin/http';
import { reorderSmsProviders } from '../../../../../src/admin/sms-service';
import { jsonError } from '../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => null)) as { orderedIds?: string[] } | null;
  if (!body?.orderedIds?.length) return jsonError('ترتیب نامعتبر است', 400);
  const result = await reorderSmsProviders(guard.userId, body.orderedIds);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}