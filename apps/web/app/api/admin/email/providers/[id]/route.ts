import { guardAdmin } from '../../../../../../src/admin/http';
import { deleteEmailProvider, updateEmailProvider } from '../../../../../../src/admin/email-service';
import { jsonError } from '../../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const { id } = await ctx.params;
  const result = await updateEmailProvider(guard.userId, id, (await request.json().catch(() => null)) ?? {});
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const { id } = await ctx.params;
  const result = await deleteEmailProvider(guard.userId, id);
  if (!result.ok) return jsonError(result.error, result.status);
  return new Response(null, { status: 204 });
}