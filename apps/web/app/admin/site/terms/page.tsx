import { PageHeader } from '@directora/ui';
import { readTermsAdmin } from '../../../../src/marketing/legal-cms-service';
import { SimpleSiteCmsPanel } from '../../../../src/admin/simple-site-cms-panel';

export const dynamic = 'force-dynamic';

export default async function AdminSiteTermsPage() {
  const admin = await readTermsAdmin(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="شرایط استفاده" description="CMS — site.terms" />
      <SimpleSiteCmsPanel
        settingKey="site.terms"
        previewHref="/terms?cms_preview=1"
        saveUrl="/api/admin/site/terms"
        publishUrl="/api/admin/site/terms/publish"
        initial={admin.draft}
      />
    </div>
  );
}