import { formatJalali } from '@directora/core';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listBlogPostsByCategorySlug } from '../../../../src/blog/service';
import { loadMarketingLoggedIn, loadMarketingSiteHeader } from '../../../../src/marketing/marketing-page-shell';
import { MarketingShell } from '../../../../src/marketing/shell';
import { BreadcrumbJsonLd } from '../../../../src/seo/json-ld';
import { readCspNonce } from '../../../../src/security/nonce';
import { canonicalUrl, defaultOpenGraph } from '../../../../src/seo/site-config';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await listBlogPostsByCategorySlug(slug, 1, 1);
  if (!data) return { title: 'دسته وبلاگ' };
  const path = `/blog/category/${slug}`;
  return {
    title: `${data.category.nameFa} | وبلاگ`,
    description: data.category.summary ?? `مقالات دسته ${data.category.nameFa}`,
    alternates: { canonical: canonicalUrl(path) },
    openGraph: defaultOpenGraph(data.category.nameFa, data.category.summary ?? '', path),
  };
}

export default async function BlogCategoryPage({ params }: Props) {
  const { slug } = await params;
  const data = await listBlogPostsByCategorySlug(slug, 1, 20);
  if (!data) notFound();
  const [siteHeader, loggedIn, nonce] = await Promise.all([
    loadMarketingSiteHeader(),
    loadMarketingLoggedIn(),
    readCspNonce(),
  ]);

  return (
    <MarketingShell loggedIn={loggedIn} siteHeader={siteHeader}>
      <BreadcrumbJsonLd
        {...(nonce ? { nonce } : {})}
        items={[
          { name: 'خانه', path: '/' },
          { name: 'وبلاگ', path: '/blog' },
          { name: data.category.nameFa, path: `/blog/category/${slug}` },
        ]}
      />
      <article className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold">{data.category.nameFa}</h1>
        {data.category.summary ? <p className="mt-2 text-subtle">{data.category.summary}</p> : null}
        <ul className="mt-6 flex flex-col gap-4">
          {data.posts.map((post) => (
            <li key={post.id} className="rounded-xl border border-border p-4">
              <Link href={`/blog/${post.slug}`} className="text-lg font-semibold text-link">
                {post.title}
              </Link>
              <p className="mt-1 text-xs text-muted tabular-nums">
                {post.publishedAt ? formatJalali(post.publishedAt, 'numeric') : ''}
              </p>
            </li>
          ))}
        </ul>
      </article>
    </MarketingShell>
  );
}