import { testSmsTemplate } from '../../../../../../src/admin/sms-template-service';
import { guardAdmin } from '../../../../../../src/admin/http';
import { jsonError } from '../../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'درخواست نامعتبر است' }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  if (
    typeof record.providerId !== 'string' ||
    typeof record.eventKey !== 'string' ||
    typeof record.phoneE164 !== 'string'
  ) {
    return Response.json({ error: 'پارامتر نامعتبر است' }, { status: 400 });
  }
  const result = await testSmsTemplate(guard.userId, {
    providerId: record.providerId,
    eventKey: record.eventKey,
    phoneE164: record.phoneE164,
  });
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json(result.data);
}