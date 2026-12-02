import { createConsoleEmailAdapter, type ConsoleEmailHook } from './console';
import { createSmtpEmailAdapter, type SmtpSettings } from './smtp';
import type { EmailAdapter, EmailAdapterId, EmailCredentials, EmailProviderRow } from '../types';

export const emailAdapterCatalog: { id: EmailAdapterId; label: string; implemented: boolean }[] = [
  { id: 'console', label: 'Console (توسعه)', implemented: true },
  { id: 'smtp', label: 'SMTP / relay', implemented: true },
  { id: 'resend', label: 'Resend API', implemented: false },
];

export function emailAdapterImplemented(id: string) {
  return emailAdapterCatalog.some((item) => item.id === id && item.implemented);
}

export function buildEmailAdapter(
  row: EmailProviderRow,
  credentials: EmailCredentials,
  options?: { consoleHook?: ConsoleEmailHook },
): EmailAdapter {
  if (row.adapter === 'console') {
    return createConsoleEmailAdapter(options?.consoleHook);
  }
  if (row.adapter === 'smtp') {
    const settings = row.settingsJson as Partial<SmtpSettings>;
    if (!settings.host || !settings.port) {
      throw new Error('smtp_settings_invalid');
    }
    const smtp: SmtpSettings = {
      host: String(settings.host),
      port: Number(settings.port),
    };
    if (typeof settings.secure === 'boolean') smtp.secure = settings.secure;
    return createSmtpEmailAdapter(credentials, smtp);
  }
  throw new Error('email_adapter_unavailable');
}