import { guardAdmin } from '../../../../../src/admin/http';
import { writeAudit } from '../../../../../src/admin/audit';
import { jsonError } from '../../../../../src/auth/http';
import { readPrivacyAdmin, savePrivacyDraft } from '../../../../../src/marketing/legal-cms-service';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const admin = await readPrivacyAdmin(process.env.DATABASE_URL);
  return Response.json({ draft: admin.draft, published: admin.published, envelope: admin.envelope });
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const body = await request.json();
  const result = await savePrivacyDraft(url, guard.userId, body);
  if (!result.ok) return jsonError(result.error, 400);
  await writeAudit({
    actorUserId: guard.userId,
    action: 'site.privacy.draft',
    targetType: 'system_setting',
    targetId: 'site.privacy',
  });
  return Response.json({ ok: true });
}