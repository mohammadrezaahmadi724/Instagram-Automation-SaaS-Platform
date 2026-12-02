import { PageHeader } from '@directora/ui';
import { readSiteHeaderAdmin } from '../../../../src/marketing/header-service';
import { HeaderCmsPanel } from './header-cms-panel';

export default async function AdminSiteHeaderPage() {
  const data = await readSiteHeaderAdmin(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="هدر و منوی سایت" description="کلید site.header — پیش‌نویس و انتشار جدا از site.home" />
      <HeaderCmsPanel
        initial={data.draft}
        publishedHasSupportLink={Boolean(
          data.envelope.published?.navItems?.some((item) => item.href === '/support-us'),
        )}
      />
    </div>
  );
}