import { guardAdmin } from '../../../../../src/admin/http';
import { listSmsLogs } from '../../../../../src/admin/sms-service';
import { jsonError } from '../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
  const kindRaw = url.searchParams.get('kind');
  const statusRaw = url.searchParams.get('status');
  const logs = await listSmsLogs({
    page,
    ...(kindRaw ? { kind: kindRaw } : {}),
    ...(statusRaw ? { status: statusRaw } : {}),
  });
  if (!logs) return jsonError('داده در دسترس نیست', 500);
  return Response.json(logs);
}