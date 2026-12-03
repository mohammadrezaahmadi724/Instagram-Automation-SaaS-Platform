import { jsonError } from '../../../src/auth/http';
import { submitContactMessage } from '../../../src/contact/contact-service';

export async function POST(request: Request) {
  const result = await submitContactMessage(request);
  if (!result.ok) return jsonError(result.error, result.status);
  return Response.json({ ok: true, id: result.data.id });
}