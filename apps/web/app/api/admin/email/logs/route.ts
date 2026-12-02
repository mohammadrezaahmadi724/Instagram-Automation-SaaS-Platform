import { guardAdmin } from '../../../../../src/admin/http';
import { listEmailMessageLogs } from '../../../../../src/admin/email-service';
import { jsonError } from '../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
  const logs = await listEmailMessageLogs(page);
  if (!logs) return jsonError('داده در دسترس نیست', 500);
  return Response.json(logs);
}