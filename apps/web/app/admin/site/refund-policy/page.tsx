import { PageHeader } from '@directora/ui';
import { readRefundAdmin } from '../../../../src/marketing/about-cms-service';
import { SimpleSiteCmsPanel } from '../../../../src/admin/simple-site-cms-panel';

export const dynamic = 'force-dynamic';

export default async function AdminRefundPolicyPage() {
  const admin = await readRefundAdmin(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="شرایط خرید و بازگشت وجه" description="CMS — site.refund_policy" />
      <SimpleSiteCmsPanel
        settingKey="site.refund_policy"
        previewHref="/refund-policy?cms_preview=1"
        saveUrl="/api/admin/site/refund-policy"
        publishUrl="/api/admin/site/refund-policy/publish"
        initial={admin.draft}
      />
    </div>
  );
}