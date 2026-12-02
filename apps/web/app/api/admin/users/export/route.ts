import { guardAdmin } from '../../../../../src/admin/http';
import { exportUsersCsv } from '../../../../../src/admin/users-export';
import { jsonError } from '../../../../../src/auth/http';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  const csv = await exportUsersCsv(query);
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