import {
  footerColumnVisibility,
  hasRichFooter,
  isPromoVisible,
  jalaliYear,
  resolveExtraCtas,
  resolveHeaderNavItems,
  resolveLoginCta,
  type HomeCmsDocument,
  type SiteHeaderContent,
} from '@directora/core';
import Link from 'next/link';
import { ThemeToggle } from '@directora/ui';
import type { ReactNode } from 'react';
import { BrandMark } from './brand-mark';
import { mergeHomeFooter } from './home-footer-defaults';
import type { PublicSiteContext } from './public-site-context';
import { SiteProfessionalFooter } from './site-professional-footer';
import { HomeMobileMenu } from './home-mobile-menu';
import { HOME_PUBLIC_NAV_LINKS } from './home-nav-links';
import { DEFAULT_SITE_HEADER, mergeSiteHeader } from './header-defaults';

export { BrandMark } from './brand-mark';

function HomePromoBar({ cms }: { cms: HomeCmsDocument | null | undefined }) {
  const promo = cms?.promo;
  if (!isPromoVisible(promo)) return null;
  const inner = (
    <span className="mx-auto flex w-full max-w-6xl items-center justify-center gap-3 px-4 py-2 text-sm font-semibold">
      {promo.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- CMS
        <img src={promo.imageUrl} alt="" className="size-6 object-contain" aria-hidden />
      ) : null}
      <span>{promo.text}</span>
    </span>
  );
  return (
    <a
      href={promo.href || '#content'}
      className="block bg-gradient-to-l from-[#FF8A3D] to-[#FFB347] text-[#021739]"
    >
      {inner}
    </a>
  );
}

function RichFooter({ cms, useDefaults }: { cms: HomeCmsDocument | null | undefined; useDefaults?: boolean }) {
  const footer = useDefaults ? mergeHomeFooter(cms?.footer) : cms?.footer;
  if (!useDefaults && !hasRichFooter(footer)) {
    return (
      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-3 border-t border-border/60 px-4 py-8 text-sm text-subtle">
        <BrandMark />
        <nav className="flex flex-wrap gap-4">
          <Link href="/privacy">حریم خصوصی</Link>
          <Link href="/en/privacy" lang="en">
            English
          </Link>
          <Link href="/terms">شرایط استفاده</Link>
          <Link href="/data-deletion">حذف داده</Link>
          <Link href="/en/data-deletion" lang="en">
            Data deletion (EN)
          </Link>
          <Link href="/contact">تماس</Link>
        </nav>
        <p>© {jalaliYear(new Date())} دایرکتورا</p>
      </footer>
    );
  }
  const merged = useDefaults ? mergeHomeFooter(cms?.footer) : (footer ?? {});
  const cols = footerColumnVisibility(merged);
  return (
    <footer className="border-t border-border/60 bg-[#021739] px-4 py-12 text-sm text-white/90">
      <div className="mx-auto grid w-full max-w-6xl gap-8 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <BrandMark />
          <p className="mt-4 text-white/70">© {jalaliYear(new Date())} دایرکتورا</p>
        </div>
        {cols.product ? (
          <FooterColumn title="محصول" links={merged.productLinks ?? []} />
        ) : null}
        {cols.guide ? <FooterColumn title="راهنما" links={merged.guideLinks ?? []} /> : null}
        {cols.legal ? <FooterColumn title="قوانین" links={merged.legalLinks ?? []} /> : null}
        {cols.contact ? (
          <div>
            <h3 className="mb-3 font-bold text-white">تماس</h3>
            <ul className="flex flex-col gap-2 text-white">
              {merged.contact?.phone ? <li>{merged.contact.phone}</li> : null}
              {merged.contact?.email ? (
                <li>
                  <a href={`mailto:${merged.contact.email}`} className="text-[#09C7FF] hover:underline">
                    {merged.contact.email}
                  </a>
                </li>
              ) : null}
              {merged.contact?.address ? (
                <li>
                  {merged.contact.address.includes('تماس') ? (
                    <Link href="/contact" className="text-[#09C7FF] hover:underline">
                      {merged.contact.address}
                    </Link>
                  ) : (
                    merged.contact.address
                  )}
                </li>
              ) : null}
            </ul>
          </div>
        ) : null}
        {cols.social ? (
          <div>
            <h3 className="mb-3 font-bold text-white">شبکه‌های اجتماعی</h3>
            <ul className="flex flex-col gap-2">
              {merged.social?.map((s) => (
                <li key={s.network}>
                  <a href={s.href} className="text-[#09C7FF] hover:underline">
                    {s.network}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h3 className="mb-3 font-bold text-white">{title}</h3>
      <ul className="flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-white/80 hover:text-[#09C7FF]"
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

function resolveMarketingHeader(
  siteHeader: SiteHeaderContent | null | undefined,
  loggedIn: boolean,
) {
  const header = mergeSiteHeader(siteHeader ?? DEFAULT_SITE_HEADER);
  const desktopNav = resolveHeaderNavItems(header, { mobile: false });
  const mobileNav = resolveHeaderNavItems(header, { mobile: true });
  const loginDesktop = resolveLoginCta(header, loggedIn, { mobile: false });
  const loginMobile = resolveLoginCta(header, loggedIn, { mobile: true });
  const extraDesktop = resolveExtraCtas(header, { mobile: false });
  const navLinks =
    desktopNav.length > 0
      ? desktopNav
      : HOME_PUBLIC_NAV_LINKS.map((link) => ({ href: link.href, label: link.label }));
  const mobileLinks =
    mobileNav.length > 0
      ? mobileNav
      : HOME_PUBLIC_NAV_LINKS.map((link) => ({ href: link.href, label: link.label }));
  return { navLinks, mobileLinks, loginDesktop, loginMobile, extraDesktop };
}

export function MarketingShell({
  loggedIn,
  children,
  homeCms,
  siteHeader,
  previewBanner,
  publicSite,
}: {
  loggedIn: boolean;
  children: ReactNode;
  homeCms?: HomeCmsDocument | null;
  siteHeader?: SiteHeaderContent | null;
  previewBanner?: boolean;
  publicSite?: PublicSiteContext | null;
}) {
  const showSiteChrome = homeCms !== undefined || siteHeader !== undefined;
  const header = showSiteChrome ? resolveMarketingHeader(siteHeader, loggedIn) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3"
      >
        پرش به محتوا
      </a>
      {previewBanner ? (
        <div className="bg-warning/15 px-4 py-2 text-center text-sm font-semibold text-warning-foreground">
          حالت پیش‌نمایش — پیش‌نویس CMS (فقط برای مدیر)
        </div>
      ) : null}
      {homeCms !== undefined ? <HomePromoBar cms={homeCms ?? null} /> : null}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 md:py-4">
          <Link href="/" aria-label="دایرکتورا" className="shrink-0">
            <BrandMark />
          </Link>
          {showSiteChrome && header ? (
            <HomeMobileMenu
              links={header.mobileLinks}
              loginHref={header.loginMobile?.href ?? (loggedIn ? '/app' : '/login')}
              loginLabel={header.loginMobile?.label ?? (loggedIn ? 'پنل' : 'ورود')}
            />
          ) : null}
          <nav className="hidden items-center gap-3 text-sm md:flex">
            {showSiteChrome && header ? (
              header.navLinks.map((link) => (
                <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center">
                  {link.label}
                </Link>
              ))
            ) : !showSiteChrome ? (
              <>
                <Link href="/#features" className="inline-flex min-h-11 items-center">
                  امکانات
                </Link>
                <Link href="/#pricing" className="inline-flex min-h-11 items-center">
                  تعرفه‌ها
                </Link>
                <Link href="/#faq" className="inline-flex min-h-11 items-center">
                  سوالات متداول
                </Link>
              </>
            ) : null}
            {!showSiteChrome ? (
              <Link href={loggedIn ? '/app/help' : '/login'} className="inline-flex min-h-11 items-center">
                راهنما
              </Link>
            ) : null}
            <ThemeToggle />
            {showSiteChrome && header
              ? header.extraDesktop.map((cta) => (
                  <Link
                    key={`${cta.href}-${cta.label}`}
                    href={cta.href}
                    className={
                      cta.style === 'primary'
                        ? 'inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground'
                        : 'inline-flex min-h-11 items-center rounded-md border border-border px-4'
                    }
                  >
                    {cta.label}
                  </Link>
                ))
              : null}
            {showSiteChrome && header?.loginDesktop ? (
              <Link
                href={header.loginDesktop.href}
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground"
              >
                {header.loginDesktop.label}
              </Link>
            ) : !showSiteChrome ? (
              <Link
                href={loggedIn ? '/app' : '/login'}
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground"
              >
                {loggedIn ? 'ورود به پنل' : 'ورود / شروع رایگان'}
              </Link>
            ) : null}
          </nav>
        </div>
      </header>
      <main id="content">{children}</main>
      {publicSite ? (
        <SiteProfessionalFooter business={publicSite.business} footer={publicSite.footer} trust={publicSite.trust} />
      ) : homeCms !== undefined ? (
        <RichFooter cms={homeCms ?? null} useDefaults />
      ) : (
        <footer className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-subtle">
          <BrandMark />
          <nav className="flex flex-wrap gap-4">
            <Link href="/privacy">حریم خصوصی</Link>
            <Link href="/en/privacy" lang="en">
              English
            </Link>
            <Link href="/terms">شرایط استفاده</Link>
            <Link href="/data-deletion">حذف داده</Link>
            <Link href="/en/data-deletion" lang="en">
              Data deletion (EN)
            </Link>
            <Link href="/contact">تماس</Link>
          </nav>
          <p>© {jalaliYear(new Date())} دایرکتورا</p>
        </footer>
      )}
    </div>
  );
}