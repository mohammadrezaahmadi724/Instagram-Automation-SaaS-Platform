import type { Metadata } from 'next';
import { loadTermsForRender } from '../../src/marketing/legal-cms-service';
import { LegalPageBody } from '../../src/marketing/legal-page-body';
import { loadMarketingPageProps } from '../../src/marketing/marketing-page-props';
import { cmsPreviewDraft } from '../../src/marketing/cms-preview';
import { MarketingShell } from '../../src/marketing/shell';

export const metadata: Metadata = {
  title: 'شرایط استفاده | دایرکتورا',
  description: 'شرایط استفاده از اتوماسیون رسمی اینستاگرام در دایرکتورا.',
};

export default async function TermsPage({
  searchParams,
}: {
  searchParams: Promise<{ cms_preview?: string }>;
}) {
  const sp = await searchParams;
  const preview = await cmsPreviewDraft(sp);
  const [{ loggedIn, publicSite }, doc] = await Promise.all([
    loadMarketingPageProps(),
    loadTermsForRender(process.env.DATABASE_URL, preview),
  ]);
  return (
    <MarketingShell loggedIn={loggedIn} publicSite={publicSite} previewBanner={preview}>
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-10">
        <h1 className="text-3xl font-bold">{doc.title ?? 'شرایط استفاده'}</h1>
        <LegalPageBody body={doc.body ?? ''} />
      </article>
    </MarketingShell>
  );
}