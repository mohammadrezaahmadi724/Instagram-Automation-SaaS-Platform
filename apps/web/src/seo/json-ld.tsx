import { canonicalUrl, siteMetadataBase } from './site-config';

export function JsonLdScript({ data, nonce }: { data: object; nonce?: string }) {
  return (
    <script
      type="application/ld+json"
      {...(nonce ? { nonce } : {})}
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function OrganizationWebSiteJsonLd({ nonce }: { nonce?: string }) {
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
    <JsonLdScript data={{ '@context': 'https://schema.org', '@graph': graph }} {...(nonce ? { nonce } : {})} />
  );
}

export function ArticleJsonLd(input: {
  title: string;
  description: string;
  path: string;
  publishedAt: string;
  modifiedAt?: string;
  imageUrl?: string | null;
  nonce?: string;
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
  return <JsonLdScript data={payload} {...(input.nonce ? { nonce: input.nonce } : {})} />;
}

export function BreadcrumbJsonLd({
  items,
  nonce,
}: {
  items: { name: string; path: string }[];
  nonce?: string;
}) {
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
  return <JsonLdScript data={payload} {...(nonce ? { nonce } : {})} />;
}