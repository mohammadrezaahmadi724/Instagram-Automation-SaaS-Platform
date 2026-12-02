import { guardAdmin } from '../../../../../../../src/admin/http';
import { sendCampaignTest } from '../../../../../../../src/admin/marketing-service';
import { jsonError } from '../../../../../../../src/auth/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { destination?: string };
  if (!body.destination) return jsonError('مقصد لازم است', 400);
  const result = await sendCampaignTest(guard.userId, id, body.destination);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({ ok: true });
}