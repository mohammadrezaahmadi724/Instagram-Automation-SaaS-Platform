import { runSmsProviderDraftTest } from '../../../../../../src/admin/sms-service';
import { guardAdmin } from '../../../../../../src/admin/http';
import { normalizeIranMobile } from '../../../../../../src/auth/phone';
import { jsonError } from '../../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') {
    return jsonError('درخواست نامعتبر است', 400);
  }
  const adapter = typeof body.adapter === 'string' ? body.adapter : '';
  const phoneRaw = typeof body.phone === 'string' ? body.phone : '';
  const phone = normalizeIranMobile(phoneRaw);
  if (!phone) {
    return jsonError('شماره مقصد معتبر نیست', 400);
  }
  const mode = body.mode === 'text' ? 'text' : 'otp';
  const credentials =
    body.credentials && typeof body.credentials === 'object'
      ? (body.credentials as Record<string, string>)
      : {};
  const settingsJson =
    body.settingsJson && typeof body.settingsJson === 'object'
      ? (body.settingsJson as Record<string, unknown>)
      : undefined;
  const result = await runSmsProviderDraftTest(guard.userId, {
    adapter,
    credentials,
    serviceLine: typeof body.serviceLine === 'string' ? body.serviceLine : null,
    adsLine: typeof body.adsLine === 'string' ? body.adsLine : null,
    otpTemplate: typeof body.otpTemplate === 'string' ? body.otpTemplate : null,
    ...(settingsJson ? { settingsJson } : {}),
    phone: phoneRaw,
    mode,
    ...(typeof body.existingProviderId === 'string'
      ? { existingProviderId: body.existingProviderId }
      : {}),
  });
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result);
}