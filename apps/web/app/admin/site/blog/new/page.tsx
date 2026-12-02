import { adminListBlogCategories } from '../../../../../src/blog/service';
import { BlogPostEditor } from '../blog-post-editor';

export default async function AdminBlogNewPage() {
  const categories = await adminListBlogCategories();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <BlogPostEditor post={null} categories={categories} isNew />
    </div>
  );
}