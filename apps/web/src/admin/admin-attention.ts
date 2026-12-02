import { getPrisma } from '@directora/db';
import { readAuthMethods } from '../auth/auth-methods';
import { readMetaAdminStatus } from './meta-service';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export type AdminAttentionItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  severity: 'warning' | 'danger';
};

export async function adminAttentionItems(): Promise<AdminAttentionItem[]> {
  const client = db();
  const items: AdminAttentionItem[] = [];
  const meta = await readMetaAdminStatus();
  if (!meta.connectionComplete) {
    items.push({
      id: 'meta',
      title: 'اتصال Meta ناقص است',
      description: 'مقادیر اتصال را در پنل یکپارچه‌سازی تکمیل کنید.',
      href: '/admin/integrations/meta',
      severity: 'warning',
    });
  }
  if (!client) return items;

  const [pendingReceipts, smsProviders, emailProviders, methods] = await Promise.all([
    client.paymentReceipt.count({ where: { status: 'PENDING' } }),
    client.smsProviderConfig.count({ where: { isActive: true } }),
    client.emailProviderConfig.count({ where: { isActive: true } }),
    readAuthMethods(),
  ]);

  if (pendingReceipts > 0) {
    items.push({
      id: 'receipts',
      title: `${pendingReceipts} فیش در انتظار`,
      description: 'بررسی و تأیید فیش‌های پرداخت کارت‌به‌کارت.',
      href: '/admin/receipts',
      severity: 'warning',
    });
  }
  if (smsProviders === 0) {
    items.push({
      id: 'sms',
      title: 'درگاه پیامک فعال نیست',
      description: 'حداقل یک ارائه‌دهندهٔ پیامک را تنظیم کنید.',
      href: '/admin/messaging/sms',
      severity: 'warning',
    });
  }
  if (emailProviders === 0) {
    items.push({
      id: 'email',
      title: 'درگاه ایمیل فعال نیست',
      description: 'SMTP یا console را برای اعلان‌ها فعال کنید.',
      href: '/admin/messaging/email',
      severity: 'warning',
    });
  }
  const enabled = [
    methods.phoneOtp.enabled,
    methods.emailPassword.enabled,
    methods.emailOtp.enabled,
    methods.magicLink.enabled,
  ].filter(Boolean).length;
  if (enabled < 2) {
    items.push({
      id: 'auth',
      title: 'تنها یک روش ورود فعال است',
      description: 'برای جلوگیری از قفل شدن کاربران، حداقل دو روش ورود روشن بماند.',
      href: '/admin/settings/auth',
      severity: 'danger',
    });
  }
  return items;
}