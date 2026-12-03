import { listSmsTemplateCatalog } from '../../../../src/admin/sms-template-service';
import { listSmsProviderCatalog, listSmsProviders } from '../../../../src/admin/sms-service';
import { SmsProvidersPanel } from './sms-providers-panel';
import { SmsTemplatesPanel } from './sms-templates-panel';

export const dynamic = 'force-dynamic';

export default async function AdminSmsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const tab = (await searchParams).tab ?? 'providers';
  const providers = (await listSmsProviders()) ?? [];
  const catalog = listSmsProviderCatalog();
  const templates = (await listSmsTemplateCatalog()) ?? null;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">درگاه پیامک</h1>
        <p className="text-sm text-muted">OTP و پیام‌های خدماتی از همین مسیر ارسال می‌شوند. کد OTP در لاگ ذخیره نمی‌شود.</p>
        <nav className="mt-3 flex gap-3 text-sm">
          <a href="/admin/messaging/sms?tab=providers" className={tab === 'providers' ? 'font-semibold' : ''}>
            درگاه‌ها
          </a>
          <a href="/admin/messaging/sms?tab=templates" className={tab === 'templates' ? 'font-semibold' : ''}>
            قالب‌ها
          </a>
        </nav>
      </div>
      {tab === 'templates' && templates ? (
        <SmsTemplatesPanel initial={templates} />
      ) : (
        <SmsProvidersPanel initial={providers} catalog={catalog} />
      )}
    </div>
  );
}