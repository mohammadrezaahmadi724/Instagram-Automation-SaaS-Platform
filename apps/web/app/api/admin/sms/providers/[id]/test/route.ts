import { guardAdmin } from '../../../../../../../src/admin/http';
import { runSmsProviderTest } from '../../../../../../../src/admin/sms-service';
import { jsonError } from '../../../../../../../src/auth/http';
import { normalizeIranMobile } from '../../../../../../../src/auth/phone';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    phone?: string;
    mode?: 'otp' | 'text';
  } | null;
  const phone = body?.phone ? normalizeIranMobile(body.phone) : null;
  if (!phone) return jsonError('شماره مقصد معتبر نیست', 400);
  const result = await runSmsProviderTest(guard.userId, id, phone, body?.mode === 'text' ? 'text' : 'otp');
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}