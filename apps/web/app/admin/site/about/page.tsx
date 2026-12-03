import { PageHeader } from '@directora/ui';
import { readAboutAdmin } from '../../../../src/marketing/about-cms-service';
import { AboutCmsPanel } from './about-cms-panel';

export const dynamic = 'force-dynamic';

export default async function AdminSiteAboutPage() {
  const admin = await readAboutAdmin(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="درباره ما" description="CMS — پیش‌نویس، انتشار و پیش‌نمایش عمومی" />
      <AboutCmsPanel initial={admin.draft} />
    </div>
  );
}