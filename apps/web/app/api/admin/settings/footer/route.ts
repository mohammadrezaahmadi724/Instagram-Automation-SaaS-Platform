import { guardAdmin } from '../../../../../src/admin/http';
import { writeAudit } from '../../../../../src/admin/audit';
import { jsonError } from '../../../../../src/auth/http';
import { readSiteFooter, saveSiteFooter } from '../../../../../src/marketing/site-settings-service';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const footer = await readSiteFooter(process.env.DATABASE_URL);
  return Response.json({ footer });
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const body = await request.json();
  const before = await readSiteFooter(url);
  const result = await saveSiteFooter(url, guard.userId, body);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.footer.update',
    targetType: 'system_setting',
    targetId: 'site.footer',
    meta: { before, after: result.data },
  });
  return Response.json({ ok: true, footer: result.data });
}