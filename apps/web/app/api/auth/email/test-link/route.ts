import { normalizeEmail } from '../../../../../src/auth/email-normalize';
import { emailTestHelperEnabled, readEmailTestLink } from '../../../../../src/auth/email-console';
import { jsonError } from '../../../../../src/auth/http';

export async function GET(request: Request) {
  if (!emailTestHelperEnabled()) return jsonError('در دسترس نیست', 404);
  const email = normalizeEmail(new URL(request.url).searchParams.get('email') ?? '');
  if (!email) return jsonError('ایمیل معتبر نیست', 400);
  const link = await readEmailTestLink(email);
  if (!link) return jsonError('لینکی پیدا نشد', 404);
  return Response.json({ link });
}