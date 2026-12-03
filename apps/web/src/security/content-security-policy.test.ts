import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildContentSecurityPolicy,
  cspHeadersForRequest,
  newCspNonce,
} from './content-security-policy';

describe('content-security-policy', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('generates nonce and embeds strict-dynamic script-src', () => {
    const nonce = newCspNonce();
    expect(nonce.length).toBeGreaterThan(10);
    const policy = buildContentSecurityPolicy(nonce);
    expect(policy).toContain(`'nonce-${nonce}'`);
    expect(policy).toContain("'strict-dynamic'");
    expect(policy).toContain('trustseal.enamad.ir');
    expect(policy).not.toContain('report-uri');
  });

  it('adds report-uri only when requested', () => {
    const nonce = newCspNonce();
    const withReport = buildContentSecurityPolicy(nonce, { reportUri: true });
    expect(withReport).toContain('report-uri /api/csp-report');
  });

  it('production enforce: single CSP header without report-uri', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('APP_ENV', 'production');
    const headers = cspHeadersForRequest('abc123');
    expect(headers).toHaveLength(1);
    const first = headers[0]!;
    expect(first.name).toBe('Content-Security-Policy');
    expect(first.value).not.toContain('report-uri');
  });

  it('staging: report-only with report-uri', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('APP_ENV', 'staging');
    const headers = cspHeadersForRequest('abc123');
    expect(headers).toHaveLength(1);
    const first = headers[0]!;
    expect(first.name).toBe('Content-Security-Policy-Report-Only');
    expect(first.value).toContain('report-uri /api/csp-report');
  });
});