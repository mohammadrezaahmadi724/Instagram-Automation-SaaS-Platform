export function newCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function isProductionEnforce(): boolean {
  return (
    process.env.NODE_ENV === 'production' && (process.env.APP_ENV ?? 'production') === 'production'
  );
}

export function buildContentSecurityPolicy(nonce: string, options?: { reportUri?: boolean }): string {
  const parts = [
    "default-src 'self'",
    "img-src 'self' data: https://trustseal.enamad.ir",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "connect-src 'self' https://trustseal.enamad.ir",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  if (options?.reportUri) {
    parts.push('report-uri /api/csp-report');
  }
  return parts.join('; ');
}

/** Production: enforcing CSP without report-uri. Other envs: report-only (optional report-uri). */
export function cspHeadersForRequest(nonce: string): { name: string; value: string }[] {
  if (isProductionEnforce()) {
    return [{ name: 'Content-Security-Policy', value: buildContentSecurityPolicy(nonce, { reportUri: false }) }];
  }
  return [
    {
      name: 'Content-Security-Policy-Report-Only',
      value: buildContentSecurityPolicy(nonce, { reportUri: true }),
    },
  ];
}