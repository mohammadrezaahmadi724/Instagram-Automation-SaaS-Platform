import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadSession } from '../../../src/auth/service';
import { getFeatureLandingBySlug } from '../../../src/blog/service';
import { loadMarketingLoggedIn, loadMarketingSiteHeader } from '../../../src/marketing/marketing-page-shell';
import { MarketingShell } from '../../../src/marketing/shell';
import { BreadcrumbJsonLd } from '../../../src/seo/json-ld';
import { readCspNonce } from '../../../src/security/nonce';
import { canonicalUrl, defaultOpenGraph } from '../../../src/seo/site-config';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const row = await getFeatureLandingBySlug(slug);
  if (!row) return { title: 'قابلیت' };
  const title = row.metaTitle?.trim() || row.titleFa;
  const description = row.metaDescription?.trim() || row.excerpt || row.titleFa;
  const path = `/features/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: canonicalUrl(path) },
    openGraph: defaultOpenGraph(title, description, path),
  };
}

export default async function FeatureLandingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  const preview = sp.preview === '1' && Boolean(session?.user.isSuperAdmin);
  const row = await getFeatureLandingBySlug(slug, preview ? { includeDraft: true } : undefined);
  if (!row) notFound();
  const [siteHeader, loggedIn, nonce] = await Promise.all([
    loadMarketingSiteHeader(),
    loadMarketingLoggedIn(),
    readCspNonce(),
  ]);

  return (
    <MarketingShell
      loggedIn={loggedIn}
      siteHeader={siteHeader}
      previewBanner={preview && row.status === 'DRAFT'}
    >
      <BreadcrumbJsonLd
        {...(nonce ? { nonce } : {})}
        items={[
          { name: 'خانه', path: '/' },
          { name: row.titleFa, path: `/features/${slug}` },
        ]}
      />
      <article className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold">{row.titleFa}</h1>
        {row.excerpt ? <p className="mt-2 text-subtle">{row.excerpt}</p> : null}
        {row.heroImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={row.heroImageUrl} alt={row.heroImageAlt ?? row.titleFa} className="mt-6 w-full rounded-xl" />
        ) : null}
        <div
          className="prose-blog mt-8 flex flex-col gap-4 text-base leading-8"
          dangerouslySetInnerHTML={{ __html: row.bodyHtml }}
        />
        <div className="mt-10 flex flex-wrap gap-3">
          {row.ctaHref ? (
            <Link href={row.ctaHref} className="rounded-md bg-primary px-4 py-2 text-primary-foreground">
              {row.ctaLabel ?? 'شروع رایگان'}
            </Link>
          ) : (
            <Link href="/login" className="rounded-md bg-primary px-4 py-2 text-primary-foreground">
              ثبت‌نام / ورود
            </Link>
          )}
          {row.blogLinkSlug ? (
            <Link href={`/blog/${row.blogLinkSlug}`} className="rounded-md border border-border px-4 py-2">
              مطالعه در وبلاگ
            </Link>
          ) : null}
        </div>
      </article>
    </MarketingShell>
  );
}