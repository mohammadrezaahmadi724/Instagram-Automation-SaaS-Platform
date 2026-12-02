import { guardAdmin } from '../../../../../src/admin/http';
import { jsonError } from '../../../../../src/auth/http';
import { readSiteHeaderAdmin, saveSiteHeaderDraft } from '../../../../../src/marketing/header-service';
import { writeAudit } from '../../../../../src/admin/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const data = await readSiteHeaderAdmin(url);
  return Response.json(data);
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const body = await request.json();
  const result = await saveSiteHeaderDraft(url, guard.userId, body);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.header.draft',
    targetType: 'system_setting',
    targetId: 'site.header',
  });
  return Response.json({ ok: true });
}