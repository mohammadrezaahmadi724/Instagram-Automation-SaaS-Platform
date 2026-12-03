import { describe, expect, it } from 'vitest';
import { ENGLISH_LEGAL_FOOTER_LINKS, mergeSiteFooter, withEnglishLegalLinks } from '../src/site-footer.js';

describe('withEnglishLegalLinks', () => {
  it('appends EN legal links when missing', () => {
    const base = [{ label: 'حریم خصوصی', href: '/privacy' }];
    const out = withEnglishLegalLinks(base);
    expect(out).toHaveLength(3);
    expect(out.map((l) => l.href)).toEqual(['/privacy', '/en/privacy', '/en/data-deletion']);
  });

  it('does not duplicate EN links', () => {
    const base = [
      { label: 'حریم خصوصی', href: '/privacy' },
      ...ENGLISH_LEGAL_FOOTER_LINKS,
    ];
    const out = withEnglishLegalLinks(base);
    expect(out).toHaveLength(3);
    expect(out).toEqual(base);
  });
});

describe('mergeSiteFooter', () => {
  it('adds English links to CMS legal column', () => {
    const merged = mergeSiteFooter({
      legalLinks: [{ label: 'Terms', href: '/terms' }],
    });
    const hrefs = merged.legalLinks?.map((l) => l.href) ?? [];
    expect(hrefs).toContain('/en/privacy');
    expect(hrefs).toContain('/en/data-deletion');
  });
});