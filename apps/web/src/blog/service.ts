import {
  isValidContentSlug,
  normalizeContentSlug,
  parseJalaliNumeric,
  parseTagsInput,
  sanitizeRichHtml,
  validateMetaDescription,
  validateMetaTitle,
} from '@directora/core';
import { getPrisma, type Prisma } from '@directora/db';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export async function listPublishedBlogPosts(page: number, pageSize: number) {
  const client = db();
  if (!client) return null;
  const take = Math.min(24, Math.max(5, pageSize));
  const skip = (Math.max(1, page) - 1) * take;
  const where: Prisma.BlogPostWhereInput = { status: 'PUBLISHED', publishedAt: { not: null } };
  const [total, rows] = await Promise.all([
    client.blogPost.count({ where }),
    client.blogPost.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      skip,
      take,
      include: { category: true },
    }),
  ]);
  return { total, page: Math.max(1, page), pageSize: take, posts: rows };
}

export async function listBlogPostsByCategorySlug(slug: string, page: number, pageSize: number) {
  const client = db();
  if (!client) return null;
  const category = await client.blogCategory.findUnique({ where: { slug } });
  if (!category) return null;
  const take = Math.min(24, Math.max(5, pageSize));
  const skip = (Math.max(1, page) - 1) * take;
  const where: Prisma.BlogPostWhereInput = {
    status: 'PUBLISHED',
    categoryId: category.id,
    publishedAt: { not: null },
  };
  const [total, rows] = await Promise.all([
    client.blogPost.count({ where }),
    client.blogPost.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      skip,
      take,
      include: { category: true },
    }),
  ]);
  return { category, total, page: Math.max(1, page), pageSize: take, posts: rows };
}

export async function getBlogPostBySlug(slug: string, options?: { includeDraft?: boolean }) {
  const client = db();
  if (!client) return null;
  const row = await client.blogPost.findUnique({ where: { slug }, include: { category: true } });
  if (!row) return null;
  if (row.status !== 'PUBLISHED' && !options?.includeDraft) return null;
  return row;
}

export async function listRelatedPosts(postId: string, categoryId: string | null, limit = 3) {
  const client = db();
  if (!client || !categoryId) return [];
  return client.blogPost.findMany({
    where: {
      id: { not: postId },
      categoryId,
      status: 'PUBLISHED',
      publishedAt: { not: null },
    },
    orderBy: { publishedAt: 'desc' },
    take: limit,
    include: { category: true },
  });
}

export async function listPublishedFeatureLandings() {
  const client = db();
  if (!client) return [];
  return client.featureLanding.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { sortOrder: 'asc' },
  });
}

export async function getFeatureLandingBySlug(slug: string, options?: { includeDraft?: boolean }) {
  const client = db();
  if (!client) return null;
  const row = await client.featureLanding.findUnique({ where: { slug } });
  if (!row) return null;
  if (row.status !== 'PUBLISHED' && !options?.includeDraft) return null;
  return row;
}

export async function sitemapPublicPaths() {
  const client = db();
  const staticPaths = [
    '/',
    '/about',
    '/pricing',
    '/blog',
    '/contact',
    '/privacy',
    '/terms',
    '/refund-policy',
    '/data-deletion',
    '/en/privacy',
    '/en/data-deletion',
    '/support-us',
  ];
  if (!client) return staticPaths;
  const [posts, features] = await Promise.all([
    client.blogPost.findMany({
      where: { status: 'PUBLISHED', publishedAt: { not: null } },
      select: { slug: true, updatedAt: true },
    }),
    client.featureLanding.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, updatedAt: true },
    }),
  ]);
  const categories = await client.blogCategory.findMany({ select: { slug: true, updatedAt: true } });
  return {
    static: staticPaths,
    posts,
    features,
    categories,
  };
}

// --- Admin ---

export async function adminListBlogPosts(page: number, pageSize: number) {
  const client = db();
  if (!client) return null;
  const take = Math.min(50, Math.max(5, pageSize));
  const skip = (Math.max(1, page) - 1) * take;
  const [total, rows] = await Promise.all([
    client.blogPost.count(),
    client.blogPost.findMany({
      orderBy: { updatedAt: 'desc' },
      skip,
      take,
      include: { category: true },
    }),
  ]);
  return { total, page, pageSize: take, posts: rows };
}

export async function adminListBlogCategories() {
  const client = db();
  if (!client) return [];
  return client.blogCategory.findMany({ orderBy: { nameFa: 'asc' } });
}

export async function adminGetBlogPost(id: string) {
  const client = db();
  if (!client) return null;
  return client.blogPost.findUnique({ where: { id }, include: { category: true } });
}

export async function adminSaveBlogPost(
  actorUserId: string,
  id: string | null,
  body: Record<string, unknown>,
) {
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'ذخیره ممکن نشد' };
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (title.length < 2) return { ok: false as const, status: 400, error: 'عنوان لازم است' };
  const slug = normalizeContentSlug(typeof body.slug === 'string' ? body.slug : title);
  if (!isValidContentSlug(slug)) return { ok: false as const, status: 400, error: 'slug نامعتبر است' };
  const metaTitleErr = validateMetaTitle(typeof body.metaTitle === 'string' ? body.metaTitle : null);
  if (metaTitleErr) return { ok: false as const, status: 400, error: metaTitleErr };
  const metaDescErr = validateMetaDescription(
    typeof body.metaDescription === 'string' ? body.metaDescription : null,
  );
  if (metaDescErr) return { ok: false as const, status: 400, error: metaDescErr };
  const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
  const bodyHtml = sanitizeRichHtml(typeof body.bodyHtml === 'string' ? body.bodyHtml : '');
  if (!bodyHtml) return { ok: false as const, status: 400, error: 'متن مقاله لازم است' };
  let publishedAt: Date | null = null;
  if (typeof body.publishedAtJalali === 'string' && body.publishedAtJalali.trim()) {
    publishedAt = parseJalaliNumeric(body.publishedAtJalali.trim());
    if (!publishedAt) return { ok: false as const, status: 400, error: 'تاریخ انتشار نامعتبر است' };
  } else if (typeof body.publishedAt === 'string' && body.publishedAt) {
    const d = new Date(body.publishedAt);
    if (!Number.isNaN(d.getTime())) publishedAt = d;
  }
  if (status === 'PUBLISHED' && !publishedAt) {
    publishedAt = new Date();
  }
  const data: Prisma.BlogPostUncheckedCreateInput = {
    title,
    slug,
    excerpt: typeof body.excerpt === 'string' ? body.excerpt.trim() || null : null,
    bodyHtml,
    heroImageUrl: typeof body.heroImageUrl === 'string' ? body.heroImageUrl.trim() || null : null,
    heroImageAlt: typeof body.heroImageAlt === 'string' ? body.heroImageAlt.trim() || null : null,
    status,
    publishedAt,
    metaTitle: typeof body.metaTitle === 'string' ? body.metaTitle.trim() || null : null,
    metaDescription: typeof body.metaDescription === 'string' ? body.metaDescription.trim() || null : null,
    tags: parseTagsInput(body.tags),
    categoryId: typeof body.categoryId === 'string' && body.categoryId ? body.categoryId : null,
    updatedByUserId: actorUserId,
  };
  if (id) {
    const saved = await client.blogPost.update({ where: { id }, data });
    return { ok: true as const, data: { id: saved.id, slug: saved.slug } };
  }
  const created = await client.blogPost.create({ data });
  return { ok: true as const, data: { id: created.id, slug: created.slug } };
}

export async function adminListFeatureLandings() {
  const client = db();
  if (!client) return [];
  return client.featureLanding.findMany({ orderBy: { sortOrder: 'asc' } });
}

export async function adminGetFeatureLanding(id: string) {
  const client = db();
  if (!client) return null;
  return client.featureLanding.findUnique({ where: { id } });
}

export async function adminSaveFeatureLanding(actorUserId: string, id: string | null, body: Record<string, unknown>) {
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'ذخیره ممکن نشد' };
  const titleFa = typeof body.titleFa === 'string' ? body.titleFa.trim() : '';
  if (titleFa.length < 2) return { ok: false as const, status: 400, error: 'عنوان لازم است' };
  const slug = normalizeContentSlug(typeof body.slug === 'string' ? body.slug : titleFa);
  if (!isValidContentSlug(slug)) return { ok: false as const, status: 400, error: 'slug نامعتبر است' };
  const metaTitleErr = validateMetaTitle(typeof body.metaTitle === 'string' ? body.metaTitle : null);
  if (metaTitleErr) return { ok: false as const, status: 400, error: metaTitleErr };
  const metaDescErr = validateMetaDescription(
    typeof body.metaDescription === 'string' ? body.metaDescription : null,
  );
  if (metaDescErr) return { ok: false as const, status: 400, error: metaDescErr };
  const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
  const bodyHtml = sanitizeRichHtml(typeof body.bodyHtml === 'string' ? body.bodyHtml : '');
  if (!bodyHtml) return { ok: false as const, status: 400, error: 'متن صفحه لازم است' };
  const data: Prisma.FeatureLandingUncheckedCreateInput = {
    titleFa,
    slug,
    excerpt: typeof body.excerpt === 'string' ? body.excerpt.trim() || null : null,
    bodyHtml,
    heroImageUrl: typeof body.heroImageUrl === 'string' ? body.heroImageUrl.trim() || null : null,
    heroImageAlt: typeof body.heroImageAlt === 'string' ? body.heroImageAlt.trim() || null : null,
    status,
    metaTitle: typeof body.metaTitle === 'string' ? body.metaTitle.trim() || null : null,
    metaDescription: typeof body.metaDescription === 'string' ? body.metaDescription.trim() || null : null,
    ctaLabel: typeof body.ctaLabel === 'string' ? body.ctaLabel.trim() || null : null,
    ctaHref: typeof body.ctaHref === 'string' ? body.ctaHref.trim() || null : null,
    blogLinkSlug: typeof body.blogLinkSlug === 'string' ? body.blogLinkSlug.trim() || null : null,
    sortOrder: Number(body.sortOrder) || 0,
    updatedByUserId: actorUserId,
  };
  if (id) {
    const saved = await client.featureLanding.update({ where: { id }, data });
    return { ok: true as const, data: { id: saved.id } };
  }
  const created = await client.featureLanding.create({ data });
  return { ok: true as const, data: { id: created.id } };
}