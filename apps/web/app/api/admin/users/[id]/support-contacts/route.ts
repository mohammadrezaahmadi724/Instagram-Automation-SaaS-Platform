import { parseSupportContactChannel } from '@directora/core';
import { guardAdmin } from '../../../../../../src/admin/http';
import { addSupportContactLog } from '../../../../../../src/admin/service';
import { jsonError } from '../../../../../../src/auth/http';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { channel?: string; summary?: string } | null;
  const channel = parseSupportContactChannel(body?.channel);
  if (!channel || typeof body?.summary !== 'string') {
    return jsonError('کانال یا خلاصه نامعتبر است', 400);
  }
  const result = await addSupportContactLog(guard.userId, id, channel, body.summary);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { status: 201 });
}