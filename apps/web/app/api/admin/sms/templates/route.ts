import {
  listSmsTemplateCatalog,
  setSmsEventEnabled,
  updateSmsPlatformSettings,
  upsertSmsTemplateBinding,
} from '../../../../../src/admin/sms-template-service';
import { guardAdmin } from '../../../../../src/admin/http';
import { jsonError } from '../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const data = await listSmsTemplateCatalog();
  if (!data) return Response.json({ error: 'داده در دسترس نیست' }, { status: 503 });
  return Response.json(data);
}

export async function PUT(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'درخواست نامعتبر است' }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  if (record.action === 'settings') {
    const result = await updateSmsPlatformSettings(guard.userId, {
      ...(typeof record.servicePaused === 'boolean' ? { servicePaused: record.servicePaused } : {}),
      ...(record.lowBalanceThreshold === null || typeof record.lowBalanceThreshold === 'number'
        ? { lowBalanceThreshold: record.lowBalanceThreshold as number | null }
        : {}),
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
    return Response.json(result.data);
  }
  if (record.action === 'toggle') {
    if (typeof record.eventKey !== 'string' || typeof record.smsEnabled !== 'boolean') {
      return Response.json({ error: 'پارامتر نامعتبر است' }, { status: 400 });
    }
    const result = await setSmsEventEnabled(guard.userId, record.eventKey, record.smsEnabled);
    if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
    return Response.json(result.data);
  }
  if (typeof record.providerId === 'string' && typeof record.eventKey === 'string') {
    const result = await upsertSmsTemplateBinding(guard.userId, {
      providerId: record.providerId,
      eventKey: record.eventKey,
      providerTemplateId: String(record.providerTemplateId ?? ''),
      paramMap:
        record.paramMap && typeof record.paramMap === 'object'
          ? (record.paramMap as Record<string, { param: string; type: 'string' | 'number' }>)
          : {},
      isEnabled: record.isEnabled !== false,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
    return Response.json(result.data);
  }
  return Response.json({ error: 'درخواست نامعتبر است' }, { status: 400 });
}