import { formatJalali } from '@directora/core';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadSession } from '../../../src/auth/service';
import { getBlogPostBySlug, listRelatedPosts } from '../../../src/blog/service';
import { loadMarketingLoggedIn, loadMarketingSiteHeader } from '../../../src/marketing/marketing-page-shell';
import { MarketingShell } from '../../../src/marketing/shell';
import { ArticleJsonLd, BreadcrumbJsonLd } from '../../../src/seo/json-ld';
import { readCspNonce } from '../../../src/security/nonce';
import { canonicalUrl, defaultOpenGraph } from '../../../src/seo/site-config';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  const preview = sp.preview === '1' && session?.user.isSuperAdmin;
  const post = await getBlogPostBySlug(slug, preview ? { includeDraft: true } : undefined);
  if (!post) return { title: 'مقاله' };
  const title = post.metaTitle?.trim() || post.title;
  const description = post.metaDescription?.trim() || post.excerpt || post.title;
  const path = `/blog/${post.slug}`;
  return {
    title,
    description,
    alternates: { canonical: canonicalUrl(path) },
    openGraph: {
      ...defaultOpenGraph(title, description, path),
      type: 'article',
      ...(post.heroImageUrl ? { images: [{ url: post.heroImageUrl, alt: post.heroImageAlt ?? post.title }] } : {}),
    },
  };
}

export default async function BlogArticlePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  const preview = sp.preview === '1' && Boolean(session?.user.isSuperAdmin);
  const post = await getBlogPostBySlug(slug, preview ? { includeDraft: true } : undefined);
  if (!post) notFound();
  const related = await listRelatedPosts(post.id, post.categoryId);
  const [siteHeader, loggedIn, nonce] = await Promise.all([
    loadMarketingSiteHeader(),
    loadMarketingLoggedIn(),
    readCspNonce(),
  ]);

  return (
    <MarketingShell
      loggedIn={loggedIn}
      siteHeader={siteHeader}
      previewBanner={preview && post.status === 'DRAFT'}
    >
      <BreadcrumbJsonLd
        {...(nonce ? { nonce } : {})}
        items={[
          { name: 'خانه', path: '/' },
          { name: 'وبلاگ', path: '/blog' },
          { name: post.title, path: `/blog/${post.slug}` },
        ]}
      />
      {post.publishedAt ? (
        <ArticleJsonLd
          {...(nonce ? { nonce } : {})}
          title={post.title}
          description={post.excerpt ?? post.title}
          path={`/blog/${post.slug}`}
          publishedAt={post.publishedAt.toISOString()}
          modifiedAt={post.updatedAt.toISOString()}
          imageUrl={post.heroImageUrl}
        />
      ) : null}
      <article className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold">{post.title}</h1>
        <p className="mt-2 text-sm text-muted tabular-nums">
          {post.publishedAt ? formatJalali(post.publishedAt, 'numeric') : 'پیش‌نویس'}
          {post.category ? ` · ${post.category.nameFa}` : ''}
        </p>
        {post.heroImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- CMS URL
          <img src={post.heroImageUrl} alt={post.heroImageAlt ?? post.title} className="mt-6 w-full rounded-xl" />
        ) : null}
        <div
          className="prose-blog mt-8 flex flex-col gap-4 text-base leading-8"
          dangerouslySetInnerHTML={{ __html: post.bodyHtml }}
        />
        {related.length > 0 ? (
          <section className="mt-10 border-t border-border pt-6">
            <h2 className="text-lg font-semibold">مقالات مرتبط</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {related.map((item) => (
                <li key={item.id}>
                  <Link href={`/blog/${item.slug}`} className="text-link">
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </MarketingShell>
  );
}