import type { MetadataRoute } from 'next';
import { sitemapPublicPaths } from '../src/blog/service';
import { canonicalUrl, seoAllowsIndexing } from '../src/seo/site-config';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!seoAllowsIndexing()) return [];
  const data = await sitemapPublicPaths();
  if (Array.isArray(data)) {
    return data.map((path) => ({ url: canonicalUrl(path), changeFrequency: 'weekly', priority: path === '/' ? 1 : 0.7 }));
  }
  const now = new Date();
  const entries: MetadataRoute.Sitemap = data.static.map((path) => ({
    url: canonicalUrl(path),
    lastModified: now,
    changeFrequency: path === '/' ? 'daily' : 'weekly',
    priority: path === '/' ? 1 : 0.7,
  }));
  for (const cat of data.categories) {
    entries.push({
      url: canonicalUrl(`/blog/category/${cat.slug}`),
      lastModified: cat.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.6,
    });
  }
  for (const post of data.posts) {
    entries.push({
      url: canonicalUrl(`/blog/${post.slug}`),
      lastModified: post.updatedAt,
      changeFrequency: 'monthly',
      priority: 0.8,
    });
  }
  for (const feature of data.features) {
    entries.push({
      url: canonicalUrl(`/features/${feature.slug}`),
      lastModified: feature.updatedAt,
      changeFrequency: 'monthly',
      priority: 0.75,
    });
  }
  return entries;
}