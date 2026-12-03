import { PageHeader } from '@directora/ui';
import { readSiteFooter } from '../../../../src/marketing/site-settings-service';
import { FooterSettingsPanel } from './footer-settings-panel';

export const dynamic = 'force-dynamic';

export default async function AdminSiteFooterPage() {
  const footer = await readSiteFooter(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="فوتر سایت" description="لینک‌های site.footer برای همهٔ صفحات عمومی" />
      <FooterSettingsPanel initial={footer} />
    </div>
  );
}