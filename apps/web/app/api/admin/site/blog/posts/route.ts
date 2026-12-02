import { guardAdmin } from '../../../../../../src/admin/http';
import { adminListBlogPosts, adminSaveBlogPost } from '../../../../../../src/blog/service';
import { jsonError } from '../../../../../../src/auth/http';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const params = new URL(request.url).searchParams;
  const page = Number(params.get('page') ?? '1');
  const pageSize = Number(params.get('pageSize') ?? '20');
  const data = await adminListBlogPosts(page, pageSize);
  if (!data) return jsonError('داده در دسترس نیست', 500);
  return Response.json(data);
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError('بدنه نامعتبر', 400);
  const result = await adminSaveBlogPost(guard.userId, null, body);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { status: 201 });
}