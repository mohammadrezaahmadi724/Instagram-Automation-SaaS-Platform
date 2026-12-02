import { guardAdmin } from '../../../../../src/admin/http';
import { jsonError } from '../../../../../src/auth/http';
import { readHomeCmsAdmin, saveHomeCms } from '../../../../../src/marketing/home-service';
import { writeAudit } from '../../../../../src/admin/audit';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const admin = await readHomeCmsAdmin(url);
  return Response.json({ cms: admin.draft, published: admin.published, envelope: admin.envelope });
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const body = await request.json();
  const result = await saveHomeCms(url, guard.userId, body);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.home.draft',
    targetType: 'system_setting',
    targetId: 'site.home',
  });
  return Response.json({ ok: true });
}