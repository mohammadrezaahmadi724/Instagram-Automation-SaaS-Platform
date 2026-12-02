import { listEmailProviderCatalog, listEmailProviders } from '../../../../src/admin/email-service';
import { EmailProvidersPanel } from './email-providers-panel';

export const dynamic = 'force-dynamic';

export default async function AdminEmailPage() {
  const providers = (await listEmailProviders()) ?? [];
  const catalog = listEmailProviderCatalog();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">درگاه ایمیل</h1>
        <p className="text-sm text-muted">
          ارسال تراکنشی از صف worker انجام می‌شود. در توسعه با EMAIL_TEST_HELPER لینک‌ها در Redis ذخیره می‌شوند.
        </p>
      </div>
      <EmailProvidersPanel initial={providers} catalog={catalog} />
    </div>
  );
}