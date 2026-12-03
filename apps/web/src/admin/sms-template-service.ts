import { normalizeSmsParamName, sampleTextForSmsIr, smsEvents, smsEventByKey } from '@directora/core';
import { getPrisma } from '@directora/db';
import { writeAudit } from './audit';
import { dispatchQueuedSms } from '../messaging/sms-runtime';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export async function listSmsTemplateCatalog() {
  const client = db();
  if (!client) return null;
  const providers = await client.smsProviderConfig.findMany({
    where: { isActive: true },
    orderBy: { priority: 'asc' },
    select: { id: true, label: true, adapter: true },
  });
  const rawBindings = await client.smsTemplate.findMany();
  const bindings = rawBindings.map((row) => ({
    id: row.id,
    providerId: row.providerId,
    eventKey: row.eventKey,
    providerTemplateId: row.providerTemplateId,
    paramMap: row.paramMap,
    isEnabled: row.isEnabled,
    lastTestAt: row.lastTestAt?.toISOString() ?? null,
    lastTestOk: row.lastTestOk,
  }));
  const settings = await client.notificationEventSetting.findMany({
    where: { eventKey: { in: smsEvents.map((item) => item.key) } },
  });
  const smsPaused = await client.systemSetting.findUnique({ where: { key: 'sms.service_paused' } });
  const threshold = await client.systemSetting.findUnique({ where: { key: 'sms.low_balance_threshold' } });
  return {
    events: smsEvents.map((event) => ({
      ...event,
      sampleTextSmsIr: sampleTextForSmsIr(event.sampleText),
      smsEnabled:
        settings.find((row) => row.eventKey === event.key)?.smsEnabled ?? event.defaultEnabled,
    })),
    providers,
    bindings,
    servicePaused: Boolean(
      smsPaused?.valueJson &&
        typeof smsPaused.valueJson === 'object' &&
        (smsPaused.valueJson as { paused?: boolean }).paused,
    ),
    lowBalanceThreshold:
      threshold?.valueJson &&
      typeof threshold.valueJson === 'object' &&
      typeof (threshold.valueJson as { value?: unknown }).value === 'number'
        ? (threshold.valueJson as { value: number }).value
        : null,
  };
}

export async function upsertSmsTemplateBinding(
  actorUserId: string,
  body: {
    providerId: string;
    eventKey: string;
    providerTemplateId: string;
    paramMap: Record<string, { param: string; type: 'string' | 'number' }>;
    isEnabled: boolean;
  },
) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  if (!smsEventByKey(body.eventKey)) return { ok: false as const, status: 400, error: 'رویداد نامعتبر است' };
  const paramMap: Record<string, { param: string; type: 'string' | 'number' }> = {};
  for (const [varName, entry] of Object.entries(body.paramMap)) {
    const norm = normalizeSmsParamName(entry.param);
    if (!norm.ok) return { ok: false as const, status: 400, error: norm.error };
    paramMap[varName] = { param: norm.name, type: entry.type === 'number' ? 'number' : 'string' };
  }
  const row = await client.smsTemplate.upsert({
    where: { providerId_eventKey: { providerId: body.providerId, eventKey: body.eventKey } },
    create: {
      providerId: body.providerId,
      eventKey: body.eventKey,
      providerTemplateId: body.providerTemplateId.trim(),
      paramMap: paramMap as object,
      isEnabled: body.isEnabled,
    },
    update: {
      providerTemplateId: body.providerTemplateId.trim(),
      paramMap: paramMap as object,
      isEnabled: body.isEnabled,
    },
  });
  await writeAudit({
    actorUserId,
    action: 'sms.template.upsert',
    targetType: 'sms_template',
    targetId: row.id,
    meta: { eventKey: body.eventKey, providerId: body.providerId },
  });
  return { ok: true as const, data: { id: row.id } };
}

export async function setSmsEventEnabled(actorUserId: string, eventKey: string, smsEnabled: boolean) {
  const event = smsEventByKey(eventKey);
  if (!event) return { ok: false as const, status: 400, error: 'رویداد نامعتبر است' };
  if (event.smsAlwaysOn && !smsEnabled) {
    return { ok: false as const, status: 400, error: 'این رویداد قابل خاموش کردن نیست' };
  }
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  await client.notificationEventSetting.upsert({
    where: { eventKey },
    create: { eventKey, emailEnabled: true, smsEnabled, inappEnabled: true },
    update: { smsEnabled },
  });
  await writeAudit({
    actorUserId,
    action: 'sms.event.toggle',
    targetType: 'notification_event',
    targetId: eventKey,
    meta: { smsEnabled },
  });
  return { ok: true as const, data: { smsEnabled } };
}

export async function updateSmsPlatformSettings(
  actorUserId: string,
  body: { servicePaused?: boolean; lowBalanceThreshold?: number | null },
) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ذخیره ممکن نشد' };
  if (body.servicePaused !== undefined) {
    await client.systemSetting.upsert({
      where: { key: 'sms.service_paused' },
      create: { key: 'sms.service_paused', valueJson: { paused: body.servicePaused } as object },
      update: { valueJson: { paused: body.servicePaused } as object },
    });
  }
  if (body.lowBalanceThreshold !== undefined) {
    await client.systemSetting.upsert({
      where: { key: 'sms.low_balance_threshold' },
      create: {
        key: 'sms.low_balance_threshold',
        valueJson: { value: body.lowBalanceThreshold } as object,
      },
      update: { valueJson: { value: body.lowBalanceThreshold } as object },
    });
  }
  await writeAudit({
    actorUserId,
    action: 'sms.settings.update',
    targetType: 'system_setting',
    targetId: 'sms',
  });
  return { ok: true as const, data: { saved: true } };
}

export async function testSmsTemplate(
  actorUserId: string,
  body: { providerId: string; eventKey: string; phoneE164: string },
) {
  const client = db();
  if (!client) return { ok: false as const, status: 503, error: 'ارسال ممکن نشد' };
  const event = smsEventByKey(body.eventKey);
  if (!event) return { ok: false as const, status: 400, error: 'رویداد نامعتبر است' };
  if (!event.wired) {
    return { ok: false as const, status: 400, error: 'این رویداد هنوز به مسیر ارسال متصل نیست' };
  }
  const vars: Record<string, string> = {};
  for (const v of event.vars) {
    if (v.name === 'code') vars.code = '847291';
    else vars[v.name] = `نمونه-${v.name}`.slice(0, v.maxLen);
  }
  const message = await client.smsMessage.create({
    data: {
      kind: 'TEST',
      eventKey: body.eventKey,
      toE164: body.phoneE164,
      status: 'QUEUED',
    },
  });
  await dispatchQueuedSms(message.id, vars);
  await client.smsTemplate.updateMany({
    where: { providerId: body.providerId, eventKey: body.eventKey },
    data: { lastTestAt: new Date(), lastTestOk: true },
  });
  await writeAudit({
    actorUserId,
    action: 'sms.template.test',
    targetType: 'sms_template',
    targetId: body.providerId,
    meta: { eventKey: body.eventKey },
  });
  return { ok: true as const, data: { messageId: message.id } };
}