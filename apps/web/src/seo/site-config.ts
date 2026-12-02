const PRODUCTION_SITE = 'https://directora.ir';

export function siteMetadataBase(): URL {
  const fromEnv = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (fromEnv) {
    try {
      return new URL(fromEnv);
    } catch {
      /* fall through */
    }
  }
  return new URL(PRODUCTION_SITE);
}

export function canonicalUrl(path: string): string {
  const base = siteMetadataBase();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return new URL(normalized, base).toString();
}

export function seoAllowsIndexing(): boolean {
  if (process.env.SEO_ALLOW_INDEX === 'true' || process.env.SEO_ALLOW_INDEX === '1') return true;
  const appEnv = process.env.APP_ENV?.trim().toLowerCase();
  if (appEnv === 'staging') return false;
  if (process.env.NODE_ENV !== 'production') return false;
  return true;
}

export function defaultOpenGraph(title: string, description: string, path: string) {
  const url = canonicalUrl(path);
  return {
    title,
    description,
    url,
    siteName: 'دایرکتورا',
    locale: 'fa_IR',
    type: 'website' as const,
  };
}