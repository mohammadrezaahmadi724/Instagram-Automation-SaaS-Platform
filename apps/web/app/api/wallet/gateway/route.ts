import { jsonError, readCookie } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';

/** Reports online top-up availability without faking a payment flow (ADR-007 pending). */
export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok) return jsonError('وارد نشده‌اید', 401);
  const configured = Boolean(process.env.PAYMENT_GATEWAY?.trim());
  return Response.json({
    onlineTopUpAvailable: false,
    configured,
    reason: 'ADR-007',
    messageFa: 'شارژ آنلاین کیف پول پس از تأیید درگاه (ADR-007) فعال می‌شود. فعلاً کارت‌به‌کارت و شارژ دستی مدیر.',
  });
}