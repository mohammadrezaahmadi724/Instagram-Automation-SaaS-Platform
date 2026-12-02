import { guardAdmin } from '../../../../src/admin/http';
import { listUsers, listUsersPaged } from '../../../../src/admin/service';
import { jsonError } from '../../../../src/auth/http';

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
    const rawSub = params.get('sub');
    const subscriptionFilter =
      rawSub === 'ACTIVE' || rawSub === 'TRIAL' || rawSub === 'NONE' ? rawSub : 'ALL';
    const result = await listUsersPaged({
      query,
      page,
      pageSize,
      sort,
      direction,
      subscriptionFilter,
    });
    if (!result) return jsonError('داده در دسترس نیست', 500);
    return Response.json(result);
  }

  const users = await listUsers(query);
  if (!users) return jsonError('داده در دسترس نیست', 500);
  return Response.json({ users });
}