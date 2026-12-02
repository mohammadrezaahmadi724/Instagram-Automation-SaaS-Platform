import { adminCreditWallet } from '../../../../../src/admin/wallet-credit';
import { guardAdmin } from '../../../../../src/admin/http';
import { jsonError } from '../../../../../src/auth/http';

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const result = await adminCreditWallet(guard.userId, await request.json());
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { status: 201 });
}