import { PageHeader } from '@directora/ui';
import { readHomeCms } from '../../../../src/marketing/home-service';
import { HomeCmsPanel } from './home-cms-panel';

export default async function AdminSiteHomePage() {
  const cms = await readHomeCms(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="صفحه اصلی سایت" description="مدیریت متن بخش‌های لندینگ — فقط Super Admin" />
      <HomeCmsPanel initial={cms} />
    </div>
  );
}