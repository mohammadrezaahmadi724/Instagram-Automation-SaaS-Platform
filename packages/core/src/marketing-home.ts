/** ترتیب بخش‌های متنی قابل ویرایش در CMS (زیر مجموعهٔ ۱۹ بلوک صفحهٔ اصلی پرامت ۰۷). */
export const homeSectionIds = [
  'hero',
  'pain_points',
  'how_it_works',
  'why_us',
  'features',
  'consult_cta',
  'activation_steps',
  'trial_card',
  'pricing',
  'for_whom',
  'iran_business',
  'faq',
] as const;

export type HomeSectionId = (typeof homeSectionIds)[number];

export type HomeCmsLink = {
  label?: string;
  href?: string;
  imageUrl?: string;
};

export type HomeCmsNewsItem = {
  title?: string;
  excerpt?: string;
  href?: string;
  date?: string;
};

export type HomeCmsPromo = {
  text?: string;
  href?: string;
  imageUrl?: string;
};

export type HomeCmsFooter = {
  productLinks?: { label: string; href: string }[];
  guideLinks?: { label: string; href: string }[];
  legalLinks?: { label: string; href: string }[];
  contact?: { phone?: string; email?: string; address?: string };
  social?: { network: string; href: string }[];
};

export type HomeCmsFloating = {
  whatsappHref?: string;
  phoneHref?: string;
  showConsultCta?: boolean;
};

export type HomeSectionOverride = {
  enabled?: boolean;
  title?: string;
  subtitle?: string;
  body?: string;
  bullets?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  imageAlt?: string;
  mediaUrl?: string;
  imageUrl?: string;
};

export type HomeCmsDocument = {
  promo?: HomeCmsPromo;
  brands?: HomeCmsLink[];
  partners?: HomeCmsLink[];
  news?: HomeCmsNewsItem[];
  footer?: HomeCmsFooter;
  floating?: HomeCmsFloating;
  sections?: Partial<Record<HomeSectionId, HomeSectionOverride>>;
  /** ترتیب نمایش بخش‌ها؛ شناسه‌های ناشناخته نادیده گرفته می‌شوند. */
  sectionOrder?: HomeSectionId[];
};

export type HomeSectionView = {
  id: HomeSectionId;
  navLabel: string | null;
  title: string;
  subtitle: string;
  body: string;
  bullets: string[];
  ctaLabel: string | null;
  ctaHref: string | null;
  imageAlt: string | null;
  mediaUrl: string | null;
  imageUrl: string | null;
  variant: 'default' | 'brand' | 'dark' | 'accent';
};

export type HomeFaqItem = { question: string; answer: string };

function isSectionVisible(section: HomeSectionView): boolean {
  const text = [section.title, section.subtitle, section.body, ...section.bullets]
    .map((s) => s.trim())
    .filter(Boolean);
  return text.length > 0;
}

function hasText(value: string | undefined): boolean {
  return Boolean(value?.trim());
}

export function isHomeCmsLinkVisible(link: HomeCmsLink | undefined): link is HomeCmsLink {
  if (!link) return false;
  return hasText(link.label) || hasText(link.imageUrl);
}

export function visibleHomeCmsLinks(links: HomeCmsLink[] | undefined): HomeCmsLink[] {
  return (links ?? []).filter(isHomeCmsLinkVisible);
}

export function isHomeCmsNewsVisible(item: HomeCmsNewsItem | undefined): item is HomeCmsNewsItem {
  if (!item) return false;
  return hasText(item.title) || hasText(item.excerpt);
}

export function visibleHomeCmsNews(items: HomeCmsNewsItem[] | undefined): HomeCmsNewsItem[] {
  return (items ?? []).filter(isHomeCmsNewsVisible);
}

export function isPromoVisible(promo: HomeCmsPromo | undefined): promo is HomeCmsPromo {
  if (!promo) return false;
  return hasText(promo.text) || hasText(promo.imageUrl);
}

function linksColumn(links: { label: string; href: string }[] | undefined): boolean {
  return Boolean(links?.some((l) => l.label.trim() && l.href.trim()));
}

export function footerColumnVisibility(footer: HomeCmsFooter | undefined) {
  const f = footer ?? {};
  return {
    product: linksColumn(f.productLinks),
    guide: linksColumn(f.guideLinks),
    legal: linksColumn(f.legalLinks),
    contact: Boolean(f.contact?.phone?.trim() || f.contact?.email?.trim() || f.contact?.address?.trim()),
    social: Boolean(f.social?.some((s) => s.network.trim() && s.href.trim())),
  };
}

export function hasRichFooter(footer: HomeCmsFooter | undefined): boolean {
  const cols = footerColumnVisibility(footer);
  return cols.product || cols.guide || cols.legal || cols.contact || cols.social;
}

export function mergeHomeSections(
  defaults: Record<HomeSectionId, HomeSectionView>,
  cms: HomeCmsDocument | null | undefined,
): HomeSectionView[] {
  const overrides = cms?.sections ?? {};
  const merged = homeSectionIds.map((id) => {
    const base = defaults[id];
    const patch = overrides[id];
    if (patch?.enabled === false) {
      return {
        ...base,
        title: '',
        subtitle: '',
        body: '',
        bullets: [],
        ctaLabel: null,
        ctaHref: null,
        mediaUrl: null,
        imageUrl: null,
      };
    }
    return {
      ...base,
      title: patch?.title?.trim() || base.title,
      subtitle: patch?.subtitle?.trim() || base.subtitle,
      body: patch?.body?.trim() || base.body,
      bullets: patch?.bullets?.length ? patch.bullets : base.bullets,
      ctaLabel: patch?.ctaLabel?.trim() || base.ctaLabel,
      ctaHref: patch?.ctaHref?.trim() || base.ctaHref,
      imageAlt: patch?.imageAlt?.trim() || base.imageAlt,
      mediaUrl: patch?.mediaUrl?.trim() || base.mediaUrl,
      imageUrl: patch?.imageUrl?.trim() || base.imageUrl,
    };
  });
  const ordered =
    cms?.sectionOrder && cms.sectionOrder.length > 0
      ? (() => {
          const byId = new Map(merged.map((row) => [row.id, row]));
          const picked: HomeSectionView[] = [];
          for (const id of cms.sectionOrder) {
            const row = byId.get(id);
            if (row) {
              picked.push(row);
              byId.delete(id);
            }
          }
          for (const row of merged) {
            if (byId.has(row.id)) picked.push(row);
          }
          return picked;
        })()
      : merged;
  return ordered.filter(isSectionVisible);
}