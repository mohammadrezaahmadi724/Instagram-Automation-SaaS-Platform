import { guardAdmin } from '../../../../../src/admin/http';
import { writeAudit } from '../../../../../src/admin/audit';
import { jsonError } from '../../../../../src/auth/http';
import { readSiteBusiness, saveSiteBusiness } from '../../../../../src/marketing/site-settings-service';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const data = await readSiteBusiness(process.env.DATABASE_URL);
  return Response.json({ business: data });
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const body = await request.json();
  const before = await readSiteBusiness(url);
  const result = await saveSiteBusiness(url, guard.userId, body);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.business.update',
    targetType: 'system_setting',
    targetId: 'site.business',
    meta: { before, after: result.data },
  });
  return Response.json({ ok: true, business: result.data });
}