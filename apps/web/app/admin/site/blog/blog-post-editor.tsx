'use client';

import { formatJalali, toPersianDigits } from '@directora/core';
import { Button, Input, Select, SelectItem, Textarea, toast } from '@directora/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { JalaliDateInput } from '../../../../src/components/jalali-date-input';

type Category = { id: string; slug: string; nameFa: string };
type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  bodyHtml: string;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  tags: string[];
  categoryId: string | null;
};

export function BlogPostEditor({
  post,
  categories,
  isNew,
}: {
  post: Post | null;
  categories: Category[];
  isNew: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [bodyHtml, setBodyHtml] = useState(post?.bodyHtml ?? '<p></p>');
  const [heroImageUrl, setHeroImageUrl] = useState(post?.heroImageUrl ?? '');
  const [heroImageAlt, setHeroImageAlt] = useState(post?.heroImageAlt ?? '');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>(post?.status ?? 'DRAFT');
  const [publishedAtJalali, setPublishedAtJalali] = useState(
    post?.publishedAt ? formatJalali(new Date(post.publishedAt), 'numeric').replace(/\u200e/g, '') : '',
  );
  const [metaTitle, setMetaTitle] = useState(post?.metaTitle ?? '');
  const [metaDescription, setMetaDescription] = useState(post?.metaDescription ?? '');
  const [tags, setTags] = useState(post?.tags.join('، ') ?? '');
  const [categoryId, setCategoryId] = useState(post?.categoryId ?? '');
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    const payload = {
      title,
      slug,
      excerpt,
      bodyHtml,
      heroImageUrl,
      heroImageAlt,
      status,
      publishedAtJalali,
      metaTitle,
      metaDescription,
      tags,
      categoryId: categoryId || null,
    };
    const url = isNew ? '/api/admin/site/blog/posts' : `/api/admin/site/blog/posts/${post?.id}`;
    const response = await fetch(url, {
      method: isNew ? 'POST' : 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
    setPending(false);
    if (!response.ok) {
      toast.error(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    toast.success('ذخیره شد');
    if (isNew && body.id) router.replace(`/admin/site/blog/${body.id}`);
    else router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/site/blog" className="text-sm text-link">
        بازگشت به فهرست
      </Link>
      <h1 className="text-2xl font-bold">{isNew ? 'مقاله جدید' : 'ویرایش مقاله'}</h1>
      {!isNew && slug ? (
        <p className="text-sm text-muted">
          پیش‌نمایش:{' '}
          <a className="text-link" href={`/blog/${slug}?preview=1`} target="_blank" rel="noreferrer">
            /blog/{slug}?preview=1
          </a>
        </p>
      ) : null}
      <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="عنوان" placeholder="عنوان" />
      <Input value={slug} onChange={(e) => setSlug(e.target.value)} aria-label="slug" dir="ltr" placeholder="slug" />
      <Textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} aria-label="خلاصه" placeholder="خلاصه" />
      <Textarea
        value={bodyHtml}
        onChange={(e) => setBodyHtml(e.target.value)}
        aria-label="متن HTML"
        className="min-h-[12rem] font-mono text-sm"
        dir="ltr"
      />
      <Input value={heroImageUrl} onChange={(e) => setHeroImageUrl(e.target.value)} aria-label="تصویر شاخص" dir="ltr" />
      <Input value={heroImageAlt} onChange={(e) => setHeroImageAlt(e.target.value)} aria-label="alt تصویر" />
      <Select label="وضعیت" value={status} onValueChange={(v) => setStatus(v as 'DRAFT' | 'PUBLISHED')}>
        <SelectItem value="DRAFT">پیش‌نویس</SelectItem>
        <SelectItem value="PUBLISHED">منتشرشده</SelectItem>
      </Select>
      <JalaliDateInput label="تاریخ انتشار (شمسی)" value={publishedAtJalali} onChange={setPublishedAtJalali} />
      <Select label="دسته" value={categoryId || 'NONE'} onValueChange={(v) => setCategoryId(v === 'NONE' ? '' : v)}>
        <SelectItem value="NONE">بدون دسته</SelectItem>
        {categories.map((cat) => (
          <SelectItem key={cat.id} value={cat.id}>
            {cat.nameFa}
          </SelectItem>
        ))}
      </Select>
      <Input value={tags} onChange={(e) => setTags(e.target.value)} aria-label="برچسب‌ها" placeholder="برچسب‌ها با ،" />
      <Input
        value={metaTitle}
        onChange={(e) => setMetaTitle(e.target.value)}
        aria-label="عنوان متا"
        placeholder="حداکثر ۶۰ نویسه"
      />
      <p className="text-xs text-muted">{toPersianDigits(String(metaTitle.length))} / ۶۰</p>
      <Textarea
        value={metaDescription}
        onChange={(e) => setMetaDescription(e.target.value)}
        aria-label="توضیح متا"
        placeholder="۱۴۰ تا ۱۵۵ نویسه"
      />
      <p className="text-xs text-muted">{toPersianDigits(String(metaDescription.length))} / ۱۵۵</p>
      <Button disabled={pending} onClick={() => void save()}>
        {pending ? 'در حال ذخیره…' : 'ذخیره'}
      </Button>
    </div>
  );
}