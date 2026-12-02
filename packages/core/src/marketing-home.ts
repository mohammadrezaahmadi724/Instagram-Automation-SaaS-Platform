export const homeSectionIds = [
  'hero',
  'api_trust',
  'pain_points',
  'product_overview',
  'how_it_works',
  'comment_to_dm',
  'dm_automation',
  'story_replies',
  'keyword_rules',
  'workspace_roles',
  'security_vault',
  'meta_compliance',
  'reporting',
  'pricing',
  'plan_highlights',
  'faq',
  'onboarding',
  'support',
  'final_cta',
] as const;

export type HomeSectionId = (typeof homeSectionIds)[number];

export type HomeSectionOverride = {
  enabled?: boolean;
  title?: string;
  subtitle?: string;
  body?: string;
  bullets?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  imageAlt?: string;
};

export type HomeCmsDocument = {
  sections?: Partial<Record<HomeSectionId, HomeSectionOverride>>;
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
  variant: 'default' | 'brand' | 'dark' | 'accent';
};

export type HomeFaqItem = { question: string; answer: string };

function isSectionVisible(section: HomeSectionView): boolean {
  const text = [section.title, section.subtitle, section.body, ...section.bullets]
    .map((s) => s.trim())
    .filter(Boolean);
  return text.length > 0;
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
      return { ...base, title: '', subtitle: '', body: '', bullets: [], ctaLabel: null, ctaHref: null };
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
    };
  });
  return merged.filter(isSectionVisible);
}