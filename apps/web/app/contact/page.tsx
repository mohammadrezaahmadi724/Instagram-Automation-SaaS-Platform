import { displayBusinessField, formatIranPhoneDisplay, type SiteBusinessInfo } from '@directora/core';
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { MarketingShell } from '../../src/marketing/shell';
import { loadMarketingPageProps } from '../../src/marketing/marketing-page-props';
import { readSiteBusiness } from '../../src/marketing/site-settings-service';
import { ContactForm } from './contact-form';
import { JsonLdScript } from '../../src/seo/json-ld';
import { readCspNonce } from '../../src/security/nonce';

export const metadata: Metadata = {
  title: 'تماس | دایرکتورا',
  description: 'راه‌های ارتباط با پشتیبانی دایرکتورا.',
};

function ContactRows({ business }: { business: SiteBusinessInfo }) {
  const rows: { label: string; node: ReactNode }[] = [];
  const mobile = displayBusinessField(formatIranPhoneDisplay(business.supportMobile ?? ''), true);
  const landline = displayBusinessField(formatIranPhoneDisplay(business.landline ?? ''), true);
  const email = displayBusinessField(business.email);
  const address = displayBusinessField(business.postalAddress);
  const postal = displayBusinessField(business.postalCode, true);
  const hours = displayBusinessField(business.supportHours);
  if (mobile)
    rows.push({
      label: 'موبایل پشتیبانی',
      node: (
        <a href={`tel:${business.supportMobile?.replace(/\s/g, '')}`} className="text-link">
          {mobile}
        </a>
      ),
    });
  if (landline)
    rows.push({
      label: 'تلفن',
      node: (
        <a href={`tel:${business.landline?.replace(/\s/g, '')}`} className="text-link">
          {landline}
        </a>
      ),
    });
  if (email)
    rows.push({
      label: 'ایمیل',
      node: (
        <a href={`mailto:${business.email}`} className="text-link" dir="ltr">
          {email}
        </a>
      ),
    });
  if (address)
    rows.push({
      label: 'آدرس',
      node: (
        <span>
          {address}
          {postal ? ` — کد پستی ${postal}` : ''}
        </span>
      ),
    });
  if (hours) rows.push({ label: 'ساعات پاسخگویی', node: hours });
  if (business.instagramUrl?.trim())
    rows.push({
      label: 'اینستاگرام',
      node: (
        <a href={business.instagramUrl} className="text-link" rel="noopener noreferrer">
          {business.instagramUrl}
        </a>
      ),
    });
  if (business.telegramUrl?.trim())
    rows.push({
      label: 'تلگرام',
      node: (
        <a href={business.telegramUrl} className="text-link" rel="noopener noreferrer">
          {business.telegramUrl}
        </a>
      ),
    });
  if (!rows.length) return null;
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {rows.map((row) => (
        <li key={row.label}>
          <span className="text-muted">{row.label}: </span>
          {row.node}
        </li>
      ))}
    </ul>
  );
}

export default async function ContactPage() {
  const [{ loggedIn, publicSite }, business, nonce] = await Promise.all([
    loadMarketingPageProps(),
    readSiteBusiness(process.env.DATABASE_URL),
    readCspNonce(),
  ]);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'تماس با دایرکتورا',
    url: `${process.env.APP_URL ?? ''}/contact`,
  };
  return (
    <MarketingShell loggedIn={loggedIn} publicSite={publicSite}>
      <JsonLdScript data={jsonLd} {...(nonce ? { nonce } : {})} />
      <article className="mx-auto grid w-full max-w-5xl gap-10 px-4 py-10 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold">ارتباط با ما</h1>
          <ContactRows business={business} />
        </div>
        <section className="rounded-lg border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold">فرم تماس</h2>
          <div className="mt-4">
            <ContactForm />
          </div>
        </section>
      </article>
    </MarketingShell>
  );
}