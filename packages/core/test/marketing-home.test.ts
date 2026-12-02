import { describe, expect, it } from 'vitest';
import { homeSectionIds, mergeHomeSections, type HomeSectionId, type HomeSectionView } from '../src/marketing-home.js';

function emptySection(id: HomeSectionId): HomeSectionView {
  return {
    id,
    navLabel: null,
    title: id === 'hero' ? 'تیتر' : 'متن',
    subtitle: '',
    body: '',
    bullets: [],
    ctaLabel: null,
    ctaHref: null,
    imageAlt: null,
    mediaUrl: null,
    variant: 'default',
  };
}

const defaults = Object.fromEntries(homeSectionIds.map((id) => [id, emptySection(id)])) as Record<
  HomeSectionId,
  HomeSectionView
>;

describe('mergeHomeSections', () => {
  it('hides section when CMS disables it', () => {
    const visible = mergeHomeSections(defaults, { sections: { pain_points: { enabled: false } } });
    expect(visible.some((s) => s.id === 'pain_points')).toBe(false);
    expect(visible.some((s) => s.id === 'hero')).toBe(true);
  });
});