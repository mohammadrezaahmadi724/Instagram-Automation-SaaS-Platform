import { guardAdmin } from '../../../../../../../src/admin/http';
import { scheduleCampaign } from '../../../../../../../src/admin/marketing-service';
import { jsonError } from '../../../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { scheduledAt?: string };
  const at = body.scheduledAt ? new Date(body.scheduledAt) : new Date();
  if (Number.isNaN(at.getTime())) return jsonError('زمان نامعتبر است', 400);
  const result = await scheduleCampaign(guard.userId, id, at);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({ ok: true });
}