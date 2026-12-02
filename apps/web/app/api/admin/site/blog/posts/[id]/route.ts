import { guardAdmin } from '../../../../../../../src/admin/http';
import { adminGetBlogPost, adminSaveBlogPost } from '../../../../../../../src/blog/service';
import { jsonError } from '../../../../../../../src/auth/http';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const post = await adminGetBlogPost(id);
  if (!post) return jsonError('یافت نشد', 404);
  return Response.json({ post });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError('بدنه نامعتبر', 400);
  const result = await adminSaveBlogPost(guard.userId, id, body);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}