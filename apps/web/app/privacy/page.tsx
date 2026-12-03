import type { Metadata } from 'next';
import { loadPrivacyForRender } from '../../src/marketing/legal-cms-service';
import { LegalPageBody } from '../../src/marketing/legal-page-body';
import { loadMarketingPageProps } from '../../src/marketing/marketing-page-props';
import { cmsPreviewDraft } from '../../src/marketing/cms-preview';
import { MarketingShell } from '../../src/marketing/shell';

export const metadata: Metadata = {
  title: 'حریم خصوصی | دایرکتورا',
  description: 'داده‌هایی که دایرکتورا از حساب اینستاگرام و فضای کاری نگه می‌دارد.',
};

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ cms_preview?: string }>;
}) {
  const sp = await searchParams;
  const preview = await cmsPreviewDraft(sp);
  const [{ loggedIn, publicSite }, doc] = await Promise.all([
    loadMarketingPageProps(),
    loadPrivacyForRender(process.env.DATABASE_URL, preview),
  ]);
  return (
    <MarketingShell loggedIn={loggedIn} publicSite={publicSite} previewBanner={preview}>
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-10">
        <h1 className="text-3xl font-bold">{doc.title ?? 'سیاست حفظ حریم خصوصی'}</h1>
        <LegalPageBody body={doc.body ?? ''} />
      </article>
    </MarketingShell>
  );
}