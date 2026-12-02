import { guardAdmin } from '../../../../../../src/admin/http';
import { adjustUserSubscriptionDays } from '../../../../../../src/admin/service';
import { jsonError } from '../../../../../../src/auth/http';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    workspaceId?: string;
    daysDelta?: number;
    reason?: string;
    confirmed?: boolean;
  } | null;
  if (!body || typeof body.workspaceId !== 'string' || typeof body.daysDelta !== 'number') {
    return jsonError('درخواست نامعتبر است', 400);
  }
  const result = await adjustUserSubscriptionDays(
    guard.userId,
    id,
    body.workspaceId,
    body.daysDelta,
    typeof body.reason === 'string' ? body.reason : '',
    body.confirmed === true,
  );
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data);
}