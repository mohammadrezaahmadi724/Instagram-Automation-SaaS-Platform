import { notFound } from 'next/navigation';
import { adminGetBlogPost, adminListBlogCategories } from '../../../../../src/blog/service';
import { BlogPostEditor } from '../blog-post-editor';

export default async function AdminBlogEditPage(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const [post, categories] = await Promise.all([adminGetBlogPost(id), adminListBlogCategories()]);
  if (!post) notFound();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <BlogPostEditor
        isNew={false}
        categories={categories}
        post={{
          ...post,
          publishedAt: post.publishedAt?.toISOString() ?? null,
        }}
      />
    </div>
  );
}