import { guardAdmin } from '../../../../../../src/admin/http';
import { jsonError } from '../../../../../../src/auth/http';
import { publishSiteHeader } from '../../../../../../src/marketing/header-service';
import { writeAudit } from '../../../../../../src/admin/audit';

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const result = await publishSiteHeader(url, guard.userId);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.header.publish',
    targetType: 'system_setting',
    targetId: 'site.header',
  });
  return Response.json({ ok: true });
}