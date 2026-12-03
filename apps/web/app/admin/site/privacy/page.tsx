import { DEFAULT_PRIVACY_PUBLISHED } from '@directora/core';
import { PageHeader } from '@directora/ui';
import { readPrivacyAdmin } from '../../../../src/marketing/legal-cms-service';
import { SimpleSiteCmsPanel } from '../../../../src/admin/simple-site-cms-panel';

export const dynamic = 'force-dynamic';

export default async function AdminSitePrivacyPage() {
  const admin = await readPrivacyAdmin(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="حریم خصوصی" description="CMS — site.privacy" />
      <SimpleSiteCmsPanel
        settingKey="site.privacy"
        previewHref="/privacy?cms_preview=1"
        saveUrl="/api/admin/site/privacy"
        publishUrl="/api/admin/site/privacy/publish"
        initial={admin.draft}
        codeDefault={DEFAULT_PRIVACY_PUBLISHED}
      />
    </div>
  );
}