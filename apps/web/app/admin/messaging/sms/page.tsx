import { listSmsProviderCatalog, listSmsProviders } from '../../../../src/admin/sms-service';
import { SmsProvidersPanel } from './sms-providers-panel';

export const dynamic = 'force-dynamic';

export default async function AdminSmsPage() {
  const providers = (await listSmsProviders()) ?? [];
  const catalog = listSmsProviderCatalog();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">درگاه پیامک</h1>
        <p className="text-sm text-muted">OTP و پیام‌های خدماتی از همین مسیر ارسال می‌شوند. کد OTP در لاگ ذخیره نمی‌شود.</p>
      </div>
      <SmsProvidersPanel initial={providers} catalog={catalog} />
    </div>
  );
}