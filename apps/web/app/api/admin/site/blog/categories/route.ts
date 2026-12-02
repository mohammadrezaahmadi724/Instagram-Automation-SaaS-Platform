import { getPrisma } from '@directora/db';
import { isValidContentSlug, normalizeContentSlug } from '@directora/core';
import { guardAdmin } from '../../../../../../src/admin/http';
import { adminListBlogCategories } from '../../../../../../src/blog/service';
import { jsonError } from '../../../../../../src/auth/http';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const categories = await adminListBlogCategories();
  return Response.json({ categories });
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => null)) as { nameFa?: string; slug?: string; summary?: string } | null;
  const nameFa = body?.nameFa?.trim() ?? '';
  if (nameFa.length < 2) return jsonError('نام دسته لازم است', 400);
  const slug = normalizeContentSlug(body?.slug ?? nameFa);
  if (!isValidContentSlug(slug)) return jsonError('slug نامعتبر است', 400);
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('ذخیره ممکن نشد', 500);
  const row = await getPrisma(url).blogCategory.create({
    data: { nameFa, slug, summary: body?.summary?.trim() || null },
  });
  return Response.json({ id: row.id, slug: row.slug }, { status: 201 });
}