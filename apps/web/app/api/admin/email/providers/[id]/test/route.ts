import { guardAdmin } from '../../../../../../../src/admin/http';
import { runEmailProviderTest } from '../../../../../../../src/admin/email-service';
import { jsonError } from '../../../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { to?: string };
  const to = typeof body.to === 'string' ? body.to : '';
  if (!to) return jsonError('ایمیل مقصد لازم است', 400);
  const result = await runEmailProviderTest(guard.userId, id, to);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}