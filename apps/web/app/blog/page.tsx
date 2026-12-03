import { formatJalali } from '@directora/core';
import type { Metadata } from 'next';
import Link from 'next/link';
import { loadMarketingLoggedIn, loadMarketingSiteHeader } from '../../src/marketing/marketing-page-shell';
import { MarketingShell } from '../../src/marketing/shell';
import { listPublishedBlogPosts } from '../../src/blog/service';
import { BreadcrumbJsonLd } from '../../src/seo/json-ld';
import { readCspNonce } from '../../src/security/nonce';
import { canonicalUrl, defaultOpenGraph } from '../../src/seo/site-config';

export const metadata: Metadata = {
  title: 'وبلاگ دایرکتورا',
  description: 'راهنما و نکات اتوماسیون اینستاگرام برای کسب‌وکارها',
  alternates: { canonical: canonicalUrl('/blog') },
  openGraph: defaultOpenGraph('وبلاگ دایرکتورا', 'راهنما و نکات اتوماسیون اینستاگرام', '/blog'),
};

export default async function BlogIndexPage() {
  const data = await listPublishedBlogPosts(1, 20);
  const posts = data?.posts ?? [];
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
        ]}
      />
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
        <h1 className="text-3xl font-bold">وبلاگ</h1>
        {posts.length === 0 ? (
          <p className="text-muted">هنوز مقاله‌ای منتشر نشده است.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {posts.map((post) => (
              <li key={post.id} className="rounded-xl border border-border p-4">
                <Link href={`/blog/${post.slug}`} className="text-xl font-semibold text-link">
                  {post.title}
                </Link>
                {post.excerpt ? <p className="mt-2 text-sm text-subtle">{post.excerpt}</p> : null}
                <p className="mt-2 text-xs text-muted tabular-nums">
                  {post.publishedAt ? formatJalali(post.publishedAt, 'numeric') : ''}
                  {post.category ? ` · ${post.category.nameFa}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </article>
    </MarketingShell>
  );
}