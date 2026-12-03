import { sanitizeRichHtml } from '@directora/core';
import type { Metadata } from 'next';
import { loadRefundForRender } from '../../src/marketing/about-cms-service';
import { MarketingShell } from '../../src/marketing/shell';
import { loadMarketingPageProps } from '../../src/marketing/marketing-page-props';

export const metadata: Metadata = {
  title: 'شرایط خرید و بازگشت وجه | دایرکتورا',
  description: 'شرایط خرید اشتراک و بازگشت وجه دایرکتورا.',
};

export default async function RefundPolicyPage({
  searchParams,
}: {
  searchParams: Promise<{ cms_preview?: string }>;
}) {
  const params = await searchParams;
  const preview = params.cms_preview === '1';
  const [{ loggedIn, publicSite }, doc] = await Promise.all([
    loadMarketingPageProps(),
    loadRefundForRender(process.env.DATABASE_URL, preview),
  ]);
  const body = sanitizeRichHtml(doc.body ?? '');
  return (
    <MarketingShell loggedIn={loggedIn} publicSite={publicSite} previewBanner={preview}>
      <article className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold">{doc.title ?? 'شرایط خرید و بازگشت وجه'}</h1>
        {body ? (
          <div
            className="prose prose-neutral mt-6 max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: body }}
          />
        ) : (
          <p className="mt-6 text-muted">محتوای این صفحه هنوز منتشر نشده است.</p>
        )}
      </article>
    </MarketingShell>
  );
}