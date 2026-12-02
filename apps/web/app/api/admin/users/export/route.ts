import { parseAcquisitionChannel, parseAdminUserSubscriptionFilter } from '@directora/core';
import { guardAdmin } from '../../../../../src/admin/http';
import { exportAdminUsersCsv } from '../../../../../src/admin/service';
import { jsonError } from '../../../../../src/auth/http';

function parseOptionalDate(raw: string | null) {
  if (!raw) return undefined;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const params = new URL(request.url).searchParams;
  const query = params.get('q')?.trim() ?? '';
  const subscriptionFilter = parseAdminUserSubscriptionFilter(params.get('sub'));
  const planId = params.get('planId')?.trim() || undefined;
  const acquisitionChannel = parseAcquisitionChannel(params.get('channel') ?? undefined);
  const endsAtFrom = parseOptionalDate(params.get('endsFrom'));
  const endsAtTo = parseOptionalDate(params.get('endsTo'));
  const igMinRaw = params.get('igMin');
  const igMaxRaw = params.get('igMax');
  const igMin = igMinRaw && /^\d+$/.test(igMinRaw) ? Number(igMinRaw) : undefined;
  const igMax = igMaxRaw && /^\d+$/.test(igMaxRaw) ? Number(igMaxRaw) : undefined;

  const csv = await exportAdminUsersCsv({
    query,
    subscriptionFilter,
    planId,
    endsAtFrom,
    endsAtTo,
    acquisitionChannel: acquisitionChannel ?? undefined,
    igMin,
    igMax,
  });
  if (!csv) return jsonError('داده در دسترس نیست', 500);
  const bom = '\uFEFF';
  return new Response(bom + csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="directora-users.csv"',
      'cache-control': 'no-store',
    },
  });
}