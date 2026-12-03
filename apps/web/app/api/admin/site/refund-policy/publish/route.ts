import { guardAdmin } from '../../../../../../src/admin/http';
import { writeAudit } from '../../../../../../src/admin/audit';
import { jsonError } from '../../../../../../src/auth/http';
import { publishRefund } from '../../../../../../src/marketing/about-cms-service';

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const result = await publishRefund(url, guard.userId);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.refund_policy.publish',
    targetType: 'system_setting',
    targetId: 'site.refund_policy',
  });
  return Response.json({ ok: true });
}