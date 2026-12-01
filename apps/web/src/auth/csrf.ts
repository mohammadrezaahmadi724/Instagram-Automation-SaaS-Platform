import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { jsonError } from './http';

export function sessionTokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function csrfTokenForSession(token: string): string | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) return null;
  return createHmac('sha256', secret).update(sessionTokenHash(token)).digest('hex');
}

export function requireCsrf(request: Request, sessionToken: string | null) {
  if (!sessionToken) return jsonError('وارد نشده‌اید', 401);
  const expected = csrfTokenForSession(sessionToken);
  if (!expected) return jsonError('ورود موقتاً در دسترس نیست', 503);

  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin) {
    try {
      if (!host || new URL(origin).host !== host) return jsonError('درخواست رد شد', 403);
    } catch {
      return jsonError('درخواست رد شد', 403);
    }
  } else if (request.headers.get('sec-fetch-site') !== 'same-origin') {
    return jsonError('درخواست رد شد', 403);
  }

  const provided = request.headers.get('x-csrf-token')?.trim() ?? '';
  if (provided.length !== expected.length) return jsonError('درخواست رد شد', 403);
  try {
    if (!timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) {
      return jsonError('درخواست رد شد', 403);
    }
  } catch {
    return jsonError('درخواست رد شد', 403);
  }
  return null;
}