import { jsonError, readCookie } from '../../../../src/auth/http';
import { submitSupportContribution } from '../../../../src/support/service';

export async function POST(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  const result = await submitSupportContribution(request, token);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json(result.data, { status: 201 });
}