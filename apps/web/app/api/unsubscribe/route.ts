import { verifyUnsubscribeToken } from '@directora/core';
import { recordConsent } from '../../../src/marketing/consent-service';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { token?: string };
  const token = typeof body.token === 'string' ? body.token : '';
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    return Response.json({ error: 'درخواست ممکن نشد' }, { status: 503 });
  }
  const payload = verifyUnsubscribeToken(token, secret);
  if (!payload) return Response.json({ error: 'لینک نامعتبر است' }, { status: 400 });
  const ua = request.headers.get('user-agent');
  await recordConsent({
    ...(payload.userId ? { userId: payload.userId } : {}),
    ...(payload.email ? { email: payload.email } : {}),
    ...(payload.phoneE164 ? { phoneE164: payload.phoneE164 } : {}),
    channel: payload.channel,
    purpose: payload.purpose,
    granted: false,
    source: 'UNSUBSCRIBE_LINK',
    ip: request.headers.get('x-forwarded-for') ?? 'local',
    ...(ua ? { userAgent: ua } : {}),
  });
  return Response.json({ ok: true });
}