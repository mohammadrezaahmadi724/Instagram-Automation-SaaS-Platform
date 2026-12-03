import { describe, expect, it } from 'vitest';
import { DEFAULT_ENAMAD_BADGE_HTML, sanitizeTrustBadgeHtml } from '../src/trust-badge.js';

describe('sanitizeTrustBadgeHtml', () => {
  it('accepts default enamad seed', () => {
    const result = sanitizeTrustBadgeHtml(DEFAULT_ENAMAD_BADGE_HTML);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.html).toContain('trustseal.enamad.ir');
      expect(result.html).toContain('alt="نماد اعتماد الکترونیکی"');
      expect(result.html).not.toContain('style=');
    }
  });

  it('rejects script injection', () => {
    const evil = `${DEFAULT_ENAMAD_BADGE_HTML}<script>alert(1)</script>`;
    const result = sanitizeTrustBadgeHtml(evil);
    expect(result.ok).toBe(false);
  });

  it('rejects foreign img src', () => {
    const evil = `<a referrerpolicy="origin" target="_blank" href="https://trustseal.enamad.ir/?id=1&Code=x"><img referrerpolicy="origin" src="https://evil.example/x.png" alt="x" code="x"></a>`;
    expect(sanitizeTrustBadgeHtml(evil).ok).toBe(false);
  });

  it('rejects onclick handler', () => {
    const evil = `<a onclick="alert(1)" referrerpolicy="origin" target="_blank" href="https://trustseal.enamad.ir/?id=1&Code=x"><img referrerpolicy="origin" src="https://trustseal.enamad.ir/logo.aspx?id=1&Code=x" code="x"></a>`;
    expect(sanitizeTrustBadgeHtml(evil).ok).toBe(false);
  });

  it('rejects iframe wrapper', () => {
    const evil = `<iframe src="https://trustseal.enamad.ir"></iframe>${DEFAULT_ENAMAD_BADGE_HTML}`;
    expect(sanitizeTrustBadgeHtml(evil).ok).toBe(false);
  });
});