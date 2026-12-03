import { guardAdmin } from '../../../../../src/admin/http';
import { writeAudit } from '../../../../../src/admin/audit';
import { jsonError } from '../../../../../src/auth/http';
import { readTrustBadges, saveTrustBadges } from '../../../../../src/marketing/site-settings-service';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const badges = await readTrustBadges(process.env.DATABASE_URL);
  return Response.json({ badges });
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const body = await request.json();
  const before = await readTrustBadges(url);
  const result = await saveTrustBadges(url, guard.userId, body);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.trust_badges.update',
    targetType: 'system_setting',
    targetId: 'site.trust_badges',
    meta: { before, after: result.data },
  });
  return Response.json({ ok: true, badges: result.data });
}