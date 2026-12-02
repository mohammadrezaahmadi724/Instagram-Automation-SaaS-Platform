import Link from 'next/link';
import { adminListBlogCategories, adminListBlogPosts } from '../../../../src/blog/service';
import { BlogPostsTable } from './blog-posts-table';

export default async function AdminBlogPage() {
  const [list, categories] = await Promise.all([adminListBlogPosts(1, 30), adminListBlogCategories()]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">وبلاگ سایت</h1>
        <Link
          href="/admin/site/blog/new"
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground"
        >
          مقاله جدید
        </Link>
      </div>
      <BlogPostsTable initial={list?.posts ?? []} categories={categories} />
    </div>
  );
}