import { guardAdmin } from '../../../../src/admin/http';
import { listReceipts } from '../../../../src/admin/service';
import { jsonError } from '../../../../src/auth/http';

function parseOptionalDate(raw: string | null) {
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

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
    from: parseOptionalDate(url.searchParams.get('from')),
    to: parseOptionalDate(url.searchParams.get('to')),
  });
  if (!data) return jsonError('داده در دسترس نیست', 500);
  return Response.json(data);
}