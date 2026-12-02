import { jsonError, readCookie } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';
import { quoteCheckout } from '../../../../src/billing/checkout';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const url = new URL(request.url);
  const planId = url.searchParams.get('planId') ?? '';
  const promoCode = url.searchParams.get('promo') ?? undefined;
  if (!planId) return jsonError('پلن لازم است', 400);
  const quoted = await quoteCheckout(profile.data.workspace.id, planId, promoCode);
  if (!quoted.ok) return jsonError(quoted.error, 400);
  return Response.json(quoted.data);
}