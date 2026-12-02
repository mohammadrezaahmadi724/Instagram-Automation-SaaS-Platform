import { parseAcquisitionChannel, parseAdminUserSubscriptionFilter } from '@directora/core';
import { guardAdmin } from '../../../../src/admin/http';
import { listUsers, listUsersPaged } from '../../../../src/admin/service';
import { jsonError } from '../../../../src/auth/http';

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
  const paginate = params.has('page') || params.has('pageSize');

  if (paginate) {
    const page = Number(params.get('page') ?? '1');
    const pageSize = Number(params.get('pageSize') ?? '15');
    const sort = params.get('sort') === 'displayName' ? 'displayName' : 'createdAt';
    const direction = params.get('direction') === 'asc' ? 'asc' : 'desc';
    const subscriptionFilter = parseAdminUserSubscriptionFilter(params.get('sub'));
    const planId = params.get('planId')?.trim() || undefined;
    const acquisitionChannel = parseAcquisitionChannel(params.get('channel') ?? undefined);
    const endsAtFrom = parseOptionalDate(params.get('endsFrom'));
    const endsAtTo = parseOptionalDate(params.get('endsTo'));
    const igMinRaw = params.get('igMin');
    const igMaxRaw = params.get('igMax');
    const igMin = igMinRaw && /^\d+$/.test(igMinRaw) ? Number(igMinRaw) : undefined;
    const igMax = igMaxRaw && /^\d+$/.test(igMaxRaw) ? Number(igMaxRaw) : undefined;

    const result = await listUsersPaged({
      query,
      page,
      pageSize,
      sort,
      direction,
      subscriptionFilter,
      planId,
      endsAtFrom,
      endsAtTo,
      acquisitionChannel: acquisitionChannel ?? undefined,
      igMin,
      igMax,
    });
    if (!result) return jsonError('داده در دسترس نیست', 500);
    return Response.json(result);
  }

  const users = await listUsers(query);
  if (!users) return jsonError('داده در دسترس نیست', 500);
  return Response.json({ users });
}