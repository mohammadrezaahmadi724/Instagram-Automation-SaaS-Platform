import {
  displayBusinessField,
  formatIranPhoneDisplay,
  jalaliYear,
  type SiteBusinessInfo,
  type SiteFooterContent,
  type TrustBadgeSlots,
} from '@directora/core';
import Link from 'next/link';
import { BrandMark } from './brand-mark';
import { TrustBadgeDisplay } from './trust-badge-display';

function FooterLinks({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  if (!links.length) return null;
  return (
    <div>
      <h3 className="mb-3 text-sm font-bold text-foreground">{title}</h3>
      <ul className="flex flex-col gap-2 text-sm text-muted">
        {links.map((link) => (
          <li key={`${link.href}-${link.label}`}>
            <Link
              href={link.href}
              className="hover:text-primary"
              {...(link.href.startsWith('/en/') ? { lang: 'en' as const } : {})}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrustBadges({ trust }: { trust: TrustBadgeSlots }) {
  const items = [trust.enamadHtml, trust.samandehiHtml].filter(
    (html): html is string => typeof html === 'string' && html.trim().length > 0,
  );
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-4">
      {items.map((html) => (
        <div key={html.slice(0, 40)} className="rounded bg-white p-1 dark:bg-white">
          <TrustBadgeDisplay html={html} />
        </div>
      ))}
    </div>
  );
}

export function SiteProfessionalFooter({
  business,
  footer,
  trust,
}: {
  business: SiteBusinessInfo;
  footer: SiteFooterContent;
  trust: TrustBadgeSlots;
}) {
  const trade = business.tradeName?.trim() || 'دایرکتورا';
  const mobile = displayBusinessField(formatIranPhoneDisplay(business.supportMobile ?? ''), true);
  const landline = displayBusinessField(formatIranPhoneDisplay(business.landline ?? ''), true);
  const email = displayBusinessField(business.email);
  const postalCode = displayBusinessField(business.postalCode, true);
  const address = displayBusinessField(business.postalAddress);
  const hours = displayBusinessField(business.supportHours);

  return (
    <footer className="border-t border-border bg-surface-sunken text-foreground dark:bg-[#021739] dark:text-white/90">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="xl:col-span-2">
          <BrandMark />
          {footer.intro ? <p className="mt-4 text-sm text-muted dark:text-white/70">{footer.intro}</p> : null}
          <div className="mt-6">
            <TrustBadges trust={trust} />
          </div>
        </div>
        <FooterLinks title="محصول" links={footer.productLinks ?? []} />
        <FooterLinks title="شرکت" links={footer.companyLinks ?? []} />
        <FooterLinks title="قوانین" links={footer.legalLinks ?? []} />
        <div className="md:col-span-2 xl:col-span-1">
          <h3 className="mb-3 text-sm font-bold">تماس</h3>
          <ul className="flex flex-col gap-2 text-sm text-muted dark:text-white/80">
            {mobile ? (
              <li>
                موبایل:{' '}
                <a href={`tel:${business.supportMobile?.replace(/\s/g, '')}`} className="text-primary hover:underline">
                  {mobile}
                </a>
              </li>
            ) : null}
            {landline ? (
              <li>
                تلفن:{' '}
                <a href={`tel:${business.landline?.replace(/\s/g, '')}`} className="text-primary hover:underline">
                  {landline}
                </a>
              </li>
            ) : null}
            {email ? (
              <li>
                ایمیل:{' '}
                <a href={`mailto:${business.email}`} className="text-primary hover:underline">
                  {email}
                </a>
              </li>
            ) : null}
            {address ? (
              <li>
                آدرس: {address}
                {postalCode ? ` — کد پستی ${postalCode}` : ''}
              </li>
            ) : null}
            {hours ? <li>ساعات پاسخگویی: {hours}</li> : null}
            {business.instagramUrl?.trim() ? (
              <li>
                <a href={business.instagramUrl} className="text-primary hover:underline" rel="noopener noreferrer">
                  اینستاگرام
                </a>
              </li>
            ) : null}
            {business.telegramUrl?.trim() ? (
              <li>
                <a href={business.telegramUrl} className="text-primary hover:underline" rel="noopener noreferrer">
                  تلگرام
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 px-4 py-4 text-center text-xs text-muted dark:text-white/60">
        © {jalaliYear(new Date())} {trade}
      </div>
    </footer>
  );
}