import type { HomeFaqItem } from '@directora/core';

export function HomeJsonLd({
  faq,
  appUrl,
  nonce,
}: {
  faq: HomeFaqItem[];
  appUrl: string;
  nonce?: string;
}) {
  const base = appUrl.replace(/\/$/, '');
  const graph = [
    {
      '@type': 'Organization',
      name: 'دایرکتورا',
      url: base,
      description: 'اتوماسیون اینستاگرام با API رسمی متا برای کسب‌وکارهای ایرانی',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'دایرکتورا',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'IRR', description: 'دوره آزمایشی ۷ روزه' },
      url: base,
    },
    {
      '@type': 'FAQPage',
      mainEntity: faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  ];
  return (
    <script
      type="application/ld+json"
      {...(nonce ? { nonce } : {})}
      dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }) }}
    />
  );
}