import { createGenericHttpAdapter, type GenericHttpSettings } from './generic-http';
import { createIppanelAdapter, type IppanelSettings } from './ippanel';
import { createKavenegarAdapter } from './kavenegar';
import { createSmsIrAdapter, type SmsIrSettings } from './smsir';
import type { SmsAdapter, SmsAdapterId, SmsCredentials, SmsProviderRow } from '../types';
import { SmsSendError } from '../types';

const implemented: SmsAdapterId[] = ['kavenegar', 'ippanel', 'smsir', 'generic_http'];

export function smsAdapterImplemented(id: string): id is SmsAdapterId {
  return implemented.includes(id as SmsAdapterId);
}

export function buildSmsAdapter(
  row: SmsProviderRow,
  credentials: SmsCredentials,
  options: { isProduction: boolean; verifiedAt?: Date | string | null },
): SmsAdapter {
  const verified = Boolean(options.verifiedAt);
  if (row.adapter === 'kavenegar') {
    const apiKey = credentials.apiKey?.trim();
    if (!apiKey) throw new SmsSendError('کلید API کاوه‌نگار تنظیم نشده است');
    return createKavenegarAdapter({ apiKey }, verified);
  }
  if (row.adapter === 'ippanel') {
    const token = credentials.apiKey?.trim() || credentials.token?.trim();
    if (!token) throw new SmsSendError('توکن IPPanel تنظیم نشده است');
    const settings = row.settingsJson as IppanelSettings;
    return createIppanelAdapter({ apiKey: token }, verified, settings ?? {});
  }
  if (row.adapter === 'smsir') {
    const key = credentials.apiKey?.trim();
    if (!key) throw new SmsSendError('کلید API SMS.ir تنظیم نشده است');
    const settings = row.settingsJson as SmsIrSettings;
    return createSmsIrAdapter({ apiKey: key }, verified, settings ?? {});
  }
  if (row.adapter === 'generic_http') {
    const settings = row.settingsJson as GenericHttpSettings;
    if (!settings?.url) throw new SmsSendError('آدرس HTTP تنظیم نشده است');
    const secretVars = Object.fromEntries(
      Object.entries(credentials).map(([key, value]) => [`secret.${key}`, value]),
    );
    return createGenericHttpAdapter(settings, secretVars, {
      isProduction: options.isProduction,
      verified,
    });
  }
  throw new SmsSendError(`سرویس‌دهنده ${row.adapter} هنوز پیاده نشده است`);
}

export const adapterCatalog: { id: SmsAdapterId; label: string; implemented: boolean }[] = [
  { id: 'kavenegar', label: 'کاوه‌نگار', implemented: true },
  { id: 'melipayamak', label: 'ملی‌پیامک', implemented: false },
  { id: 'smsir', label: 'SMS.ir', implemented: true },
  { id: 'ippanel', label: 'فراز اس‌ام‌اس (IPPanel)', implemented: true },
  { id: 'ghasedak', label: 'قاصدک', implemented: false },
  { id: 'generic_http', label: 'HTTP عمومی', implemented: true },
];