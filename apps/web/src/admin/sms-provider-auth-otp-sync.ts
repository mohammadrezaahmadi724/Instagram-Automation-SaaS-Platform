import { resolvedOtpParamName } from './sms-provider-connection';
import { getPrisma } from '@directora/db';

type DbClient = ReturnType<typeof getPrisma>;

type ProviderRow = {
  id: string;
  adapter: string;
  otpTemplate: string | null;
  settingsJson: unknown;
};

type PreviousSnapshot = {
  otpTemplate: string | null;
  settingsJson: unknown;
} | null;

function otpBindingChanged(
  adapter: string,
  prev: PreviousSnapshot,
  next: ProviderRow,
): boolean {
  if (!prev) return true;
  const prevTpl = prev.otpTemplate?.trim() ?? '';
  const nextTpl = next.otpTemplate?.trim() ?? '';
  if (prevTpl !== nextTpl) return true;
  const prevSettings =
    prev.settingsJson && typeof prev.settingsJson === 'object'
      ? (prev.settingsJson as Record<string, unknown>)
      : {};
  const nextSettings =
    next.settingsJson && typeof next.settingsJson === 'object'
      ? (next.settingsJson as Record<string, unknown>)
      : {};
  const before = resolvedOtpParamName(adapter, prevSettings);
  const after = resolvedOtpParamName(adapter, nextSettings);
  if ('error' in before || 'error' in after) return false;
  return before.name !== after.name;
}

export async function syncProviderAuthOtpTemplate(
  client: DbClient,
  row: ProviderRow,
  previous: PreviousSnapshot,
) {
  if (row.adapter !== 'smsir' && row.adapter !== 'ippanel') return;
  const templateId = row.otpTemplate?.trim();
  if (!templateId) return;

  const settings =
    row.settingsJson && typeof row.settingsJson === 'object'
      ? (row.settingsJson as Record<string, unknown>)
      : {};
  const paramResolved = resolvedOtpParamName(row.adapter, settings);
  if ('error' in paramResolved) return;

  const paramType = row.adapter === 'smsir' ? 'string' : 'number';
  const paramMap = { code: { param: paramResolved.name, type: paramType } } as const;

  const existing = await client.smsTemplate.findUnique({
    where: { providerId_eventKey: { providerId: row.id, eventKey: 'auth.otp' } },
  });

  const bindingChanged = otpBindingChanged(row.adapter, previous, row);

  if (existing && !existing.isEnabled && !bindingChanged) {
    return;
  }

  if (!existing || bindingChanged) {
    await client.smsTemplate.upsert({
      where: { providerId_eventKey: { providerId: row.id, eventKey: 'auth.otp' } },
      create: {
        providerId: row.id,
        eventKey: 'auth.otp',
        providerTemplateId: templateId,
        paramMap,
        isEnabled: true,
      },
      update: {
        providerTemplateId: templateId,
        paramMap,
        ...(bindingChanged ? { isEnabled: true } : {}),
      },
    });
  }
}