import { describe, expect, it } from 'vitest';
import { homeSectionIds, mergeHomeSections, type HomeSectionId, type HomeSectionView } from '../src/marketing-home.js';

function emptySection(id: HomeSectionId): HomeSectionView {
  return {
    id,
    navLabel: null,
    title: id === 'hero' ? 'تیتر' : id === 'api_trust' ? 'اعتماد' : 'متن',
    subtitle: '',
    body: '',
    bullets: [],
    ctaLabel: null,
    ctaHref: null,
    imageAlt: null,
    variant: 'default',
  };
}

const defaults = Object.fromEntries(homeSectionIds.map((id) => [id, emptySection(id)])) as Record<
  HomeSectionId,
  HomeSectionView
>;

describe('mergeHomeSections', () => {
  it('hides section when CMS disables it', () => {
    const visible = mergeHomeSections(defaults, { sections: { api_trust: { enabled: false } } });
    expect(visible.some((s) => s.id === 'api_trust')).toBe(false);
    expect(visible.some((s) => s.id === 'hero')).toBe(true);
  });
});