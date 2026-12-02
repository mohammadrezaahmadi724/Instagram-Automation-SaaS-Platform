import { PageHeader } from '@directora/ui';
import { readHomeCmsAdmin } from '../../../../src/marketing/home-service';
import { HomeCmsPanel } from './home-cms-panel';

export default async function AdminSiteHomePage() {
  const admin = await readHomeCmsAdmin(process.env.DATABASE_URL);
  const cms = admin.draft;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="صفحه اصلی سایت" description="مدیریت متن بخش‌های لندینگ — فقط Super Admin" />
      <HomeCmsPanel initial={cms} />
    </div>
  );
}