import { getPrisma } from '@directora/db';
import { requireCsrf } from '../../../../src/auth/csrf';
import { jsonError, readCookie, rejectCrossSite } from '../../../../src/auth/http';
import { loadSession } from '../../../../src/auth/service';

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  const csrfBlock = requireCsrf(request, token);
  if (csrfBlock) return csrfBlock;
  const session = token ? await loadSession(token) : null;
  if (!session) return jsonError('وارد نشده‌اید', 401);
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 503);
  await getPrisma(url).user.update({
    where: { id: session.user.id },
    data: { onboardingDismissedAt: new Date() },
  });
  return Response.json({ ok: true });
}