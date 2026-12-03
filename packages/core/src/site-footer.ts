export type SiteFooterLink = { label: string; href: string };

export type SiteFooterContent = {
  intro?: string;
  productLinks?: SiteFooterLink[];
  companyLinks?: SiteFooterLink[];
  legalLinks?: SiteFooterLink[];
};

export const DEFAULT_SITE_FOOTER: SiteFooterContent = {
  intro: 'اتوماسیون پیام دایرکت اینستاگرام با API رسمی متا — بدون رمز عبور اینستاگرام.',
  productLinks: [
    { label: 'قابلیت‌ها', href: '/#features' },
    { label: 'قیمت‌ها', href: '/pricing' },
    { label: 'وبلاگ', href: '/blog' },
  ],
  companyLinks: [
    { label: 'درباره ما', href: '/about' },
    { label: 'تماس با ما', href: '/contact' },
    { label: 'حمایت از سازنده', href: '/support-us' },
  ],
  legalLinks: [
    { label: 'قوانین و مقررات', href: '/terms' },
    { label: 'حریم خصوصی', href: '/privacy' },
    { label: 'شرایط خرید و بازگشت وجه', href: '/refund-policy' },
  ],
};

export function mergeSiteFooter(input: SiteFooterContent | undefined | null): SiteFooterContent {
  const f = input ?? {};
  const pickLinks = (links: SiteFooterLink[] | undefined, fallback: SiteFooterLink[]) =>
    links?.filter((l) => l.label.trim() && l.href.trim()).length
      ? links!.filter((l) => l.label.trim() && l.href.trim())
      : fallback;
  const intro = f.intro?.trim() || DEFAULT_SITE_FOOTER.intro;
  const merged: SiteFooterContent = {
    productLinks: pickLinks(f.productLinks, DEFAULT_SITE_FOOTER.productLinks ?? []),
    companyLinks: pickLinks(f.companyLinks, DEFAULT_SITE_FOOTER.companyLinks ?? []),
    legalLinks: pickLinks(f.legalLinks, DEFAULT_SITE_FOOTER.legalLinks ?? []),
  };
  if (intro) merged.intro = intro;
  return merged;
}