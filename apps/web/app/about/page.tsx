import { displayBusinessField, formatIranPhoneDisplay, toPersianDigits, type AboutCmsSection } from '@directora/core';
import type { Metadata } from 'next';
import Link from 'next/link';
import { loadAboutForRender } from '../../src/marketing/about-cms-service';
import { cmsPreviewDraft } from '../../src/marketing/cms-preview';
import { MarketingShell } from '../../src/marketing/shell';
import { loadMarketingPageProps } from '../../src/marketing/marketing-page-props';
import { readSiteBusiness } from '../../src/marketing/site-settings-service';
import { JsonLdScript } from '../../src/seo/json-ld';
import { readCspNonce } from '../../src/security/nonce';

export const metadata: Metadata = {
  title: 'درباره ما | دایرکتورا',
  description: 'معرفی دایرکتورا — اتوماسیون دایرکت اینستاگرام با API رسمی متا.',
};

function SectionBlock({ section }: { section?: AboutCmsSection }) {
  if (!section?.title && !section?.body && !section?.bullets?.length) return null;
  return (
    <section className="flex flex-col gap-3">
      {section.title ? <h2 className="text-xl font-bold">{section.title}</h2> : null}
      {section.body ? <p className="text-muted leading-7">{section.body}</p> : null}
      {section.bullets?.length ? (
        <ul className="list-disc pe-4 text-muted">
          {section.bullets.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default async function AboutPage({
  searchParams,
}: {
  searchParams: Promise<{ cms_preview?: string }>;
}) {
  const params = await searchParams;
  const preview = await cmsPreviewDraft(params);
  const [{ loggedIn, publicSite }, doc, business, nonce] = await Promise.all([
    loadMarketingPageProps(),
    loadAboutForRender(process.env.DATABASE_URL, preview),
    readSiteBusiness(process.env.DATABASE_URL),
    readCspNonce(),
  ]);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'AboutPage', name: doc.heroTitle ?? 'درباره دایرکتورا', url: `${process.env.APP_URL ?? ''}/about` },
      {
        '@type': 'Organization',
        name: business.tradeName ?? 'دایرکتورا',
        email: business.email,
        url: process.env.APP_URL ?? '',
      },
    ],
  };
  const mobile = displayBusinessField(formatIranPhoneDisplay(business.supportMobile ?? ''), true);
  return (
    <MarketingShell loggedIn={loggedIn} publicSite={publicSite} previewBanner={preview}>
      <JsonLdScript data={jsonLd} {...(nonce ? { nonce } : {})} />
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">{doc.heroTitle ?? 'درباره ما'}</h1>
          {doc.heroSubtitle ? <p className="text-muted">{doc.heroSubtitle}</p> : null}
        </header>
        {doc.intro ? <SectionBlock section={doc.intro} /> : null}
        {doc.mission ? <SectionBlock section={doc.mission} /> : null}
        {doc.whyDirectora ? <SectionBlock section={doc.whyDirectora} /> : null}
        <section className="rounded-lg border border-border bg-surface-sunken p-6">
          <h2 className="text-lg font-semibold">اطلاعات تماس</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
            {mobile ? <li>موبایل: {toPersianDigits(mobile)}</li> : null}
            {business.email ? (
              <li>
                ایمیل:{' '}
                <a href={`mailto:${business.email}`} className="text-link">
                  {business.email}
                </a>
              </li>
            ) : null}
            {business.postalAddress?.trim() ? <li>آدرس: {business.postalAddress}</li> : null}
          </ul>
          <Link href="/contact" className="mt-4 inline-block text-link">
            صفحهٔ تماس
          </Link>
        </section>
      </article>
    </MarketingShell>
  );
}