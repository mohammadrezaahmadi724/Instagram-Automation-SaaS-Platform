import { requireCsrf } from '../auth/csrf';
import { jsonError, readCookie, rejectCrossSite } from '../auth/http';
import { requireSuperAdmin } from './service';

export async function guardAdmin(request: Request, options?: { csrf?: boolean }) {
  const blocked = rejectCrossSite(request);
  if (blocked) return { response: blocked };
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (options?.csrf && request.method !== 'GET' && request.method !== 'HEAD') {
    const csrfBlock = requireCsrf(request, token);
    if (csrfBlock) return { response: csrfBlock };
  }
  const auth = await requireSuperAdmin(token);
  if (!auth.ok) return { response: jsonError(auth.error, auth.status) };
  return { userId: auth.userId, token };
}
