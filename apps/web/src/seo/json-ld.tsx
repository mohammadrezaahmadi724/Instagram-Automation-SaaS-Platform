import { canonicalUrl, siteMetadataBase } from './site-config';

export function OrganizationWebSiteJsonLd() {
  const base = siteMetadataBase().origin;
  const graph = [
    {
      '@type': 'Organization',
      name: 'دایرکتورا',
      url: base,
      logo: `${base}/brand/directora-logo.png`,
    },
    {
      '@type': 'WebSite',
      name: 'دایرکتورا',
      url: base,
      inLanguage: 'fa-IR',
    },
  ];
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }) }}
    />
  );
}

export function ArticleJsonLd(input: {
  title: string;
  description: string;
  path: string;
  publishedAt: string;
  modifiedAt?: string;
  imageUrl?: string | null;
}) {
  const url = canonicalUrl(input.path);
  const payload = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.title,
    description: input.description,
    url,
    datePublished: input.publishedAt,
    dateModified: input.modifiedAt ?? input.publishedAt,
    author: { '@type': 'Organization', name: 'دایرکتورا' },
    publisher: { '@type': 'Organization', name: 'دایرکتورا' },
    ...(input.imageUrl ? { image: [input.imageUrl] } : {}),
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }} />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; path: string }[] }) {
  const payload = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }} />
  );
}