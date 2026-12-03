import { withEnglishLegalLinks, type HomeCmsFooter } from '@directora/core';

/** فوتر پیش‌فرض صفحهٔ اصلی — فقط لینک‌های واقعی سایت عمومی */
export const DEFAULT_HOME_FOOTER: HomeCmsFooter = {
  productLinks: [
    { label: 'امکانات', href: '/#features' },
    { label: 'نحوه کار', href: '/#how_it_works' },
    { label: 'چرا دایرکتورا', href: '/#why_us' },
    { label: 'تعرفه‌ها', href: '/pricing' },
  ],
  guideLinks: [
    { label: 'سوالات متداول', href: '/#faq' },
    { label: 'تماس با ما', href: '/contact' },
    { label: 'ورود / ثبت‌نام', href: '/login' },
  ],
  legalLinks: withEnglishLegalLinks([
    { label: 'حریم خصوصی', href: '/privacy' },
    { label: 'شرایط استفاده', href: '/terms' },
    { label: 'حذف داده', href: '/data-deletion' },
  ]),
  contact: {
    address: 'پشتیبانی از طریق صفحهٔ تماس',
  },
};

export function mergeHomeFooter(cms: HomeCmsFooter | undefined): HomeCmsFooter {
  const f = cms ?? {};
  const social = f.social?.filter((s) => s.network.trim() && s.href.trim()) ?? [];
  const contact =
    f.contact?.phone?.trim() || f.contact?.email?.trim() || f.contact?.address?.trim()
      ? f.contact
      : (DEFAULT_HOME_FOOTER.contact ?? {});
  const merged: HomeCmsFooter = {
    productLinks: f.productLinks?.length ? f.productLinks : (DEFAULT_HOME_FOOTER.productLinks ?? []),
    guideLinks: f.guideLinks?.length ? f.guideLinks : (DEFAULT_HOME_FOOTER.guideLinks ?? []),
    legalLinks: withEnglishLegalLinks(
      f.legalLinks?.length ? f.legalLinks : (DEFAULT_HOME_FOOTER.legalLinks ?? []),
    ),
    contact,
  };
  if (social.length > 0) merged.social = social;
  return merged;
}