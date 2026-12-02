'use client';

import { formatJalali } from '@directora/core';
import { Badge } from '@directora/ui';
import Link from 'next/link';

type Post = {
  id: string;
  title: string;
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: Date | string | null;
  category: { nameFa: string } | null;
};

export function BlogPostsTable({ initial, categories }: { initial: Post[]; categories: unknown[] }) {
  void categories;
  if (initial.length === 0) {
    return <p className="text-muted">مقاله‌ای ثبت نشده — فقط seed پیش‌نویس یا «مقاله جدید».</p>;
  }
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">فهرست مقالات</caption>
      <thead>
        <tr className="border-b border-border text-start">
          <th className="px-2 py-2">عنوان</th>
          <th className="px-2 py-2">وضعیت</th>
          <th className="px-2 py-2">تاریخ</th>
          <th className="px-2 py-2">عملیات</th>
        </tr>
      </thead>
      <tbody>
        {initial.map((post) => (
          <tr key={post.id} className="border-b border-border">
            <td className="px-2 py-2">{post.title}</td>
            <td className="px-2 py-2">
              <Badge variant={post.status === 'PUBLISHED' ? 'success' : 'neutral'}>
                {post.status === 'PUBLISHED' ? 'منتشرشده' : 'پیش‌نویس'}
              </Badge>
            </td>
            <td className="px-2 py-2 tabular-nums">
              {post.publishedAt ? formatJalali(new Date(post.publishedAt), 'numeric') : '—'}
            </td>
            <td className="px-2 py-2">
              <Link href={`/admin/site/blog/${post.id}`} className="text-link">
                ویرایش
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}