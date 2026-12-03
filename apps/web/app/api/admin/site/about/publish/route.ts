import { guardAdmin } from '../../../../../../src/admin/http';
import { writeAudit } from '../../../../../../src/admin/audit';
import { jsonError } from '../../../../../../src/auth/http';
import { publishAbout } from '../../../../../../src/marketing/about-cms-service';

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const result = await publishAbout(url, guard.userId);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.about.publish',
    targetType: 'system_setting',
    targetId: 'site.about',
  });
  return Response.json({ ok: true });
}