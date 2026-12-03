import { z } from 'zod';
import { readCookie } from '../../../../../src/auth/http';
import { requireCsrf } from '../../../../../src/auth/csrf';
import { loadSession } from '../../../../../src/auth/service';
import { verifyAccountPhoneOtp } from '../../../../../src/auth/phone-link-service';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  phone: z.string().min(10).max(20),
  code: z.string().regex(/^\d{6}$/),
});

export async function POST(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) {
    return Response.json({ error: 'وارد نشده‌اید' }, { status: 401 });
  }
  const csrfBlock = requireCsrf(request, token);
  if (csrfBlock) return csrfBlock;
  const session = await loadSession(token);
  if (!session) {
    return Response.json({ error: 'وارد نشده‌اید' }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: 'درخواست نامعتبر است' }, { status: 400 });
  }
  const result = await verifyAccountPhoneOtp(session.userId, parsed.data.phone, parsed.data.code);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json(result.data);
}