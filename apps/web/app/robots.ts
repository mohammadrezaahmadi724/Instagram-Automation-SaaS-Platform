import type { MetadataRoute } from 'next';
import { seoAllowsIndexing, siteMetadataBase } from '../src/seo/site-config';

export default function robots(): MetadataRoute.Robots {
  const base = siteMetadataBase().origin;
  if (!seoAllowsIndexing()) {
    return {
      rules: { userAgent: '*', disallow: '/' },
      sitemap: `${base}/sitemap.xml`,
    };
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/app', '/api', '/design', '/login', '/register', '/?cms_preview='],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}