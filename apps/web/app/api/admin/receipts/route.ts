import { parseFilterDateParam } from '@directora/core';
import { guardAdmin } from '../../../../src/admin/http';
import { listReceipts } from '../../../../src/admin/service';
import { jsonError } from '../../../../src/auth/http';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
  const kindRaw = url.searchParams.get('kind');
  const kind = kindRaw === 'SUBSCRIPTION' || kindRaw === 'SUPPORT' ? kindRaw : null;
  const data = await listReceipts({
    status: url.searchParams.get('status'),
    page,
    kind,
    from: parseFilterDateParam(url.searchParams.get('from'), 'start') ?? null,
    to: parseFilterDateParam(url.searchParams.get('to'), 'end') ?? null,
  });
  if (!data) return jsonError('داده در دسترس نیست', 500);
  return Response.json(data);
}