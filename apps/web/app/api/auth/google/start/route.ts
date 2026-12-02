import { redirect } from 'next/navigation';
import { readCookie } from '../../../../../src/auth/http';
import { loadSession } from '../../../../../src/auth/service';
import { startGoogleOAuth } from '../../../../../src/auth/google-oauth';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const intent = url.searchParams.get('intent') === 'link' ? 'link' : 'login';
  const callback = url.searchParams.get('callback') ?? '/app';
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  const session = token ? await loadSession(token) : null;
  if (intent === 'link' && !session) {
    return Response.redirect(new URL(`/login?callback=${encodeURIComponent(callback)}`, request.url));
  }
  const result = await startGoogleOAuth({
    mode: intent,
    callback,
    ...(session && intent === 'link' ? { userId: session.userId } : {}),
  });
  if (!result.ok) {
    const back = new URL('/login', request.url);
    back.searchParams.set('error', encodeURIComponent(result.error));
    return Response.redirect(back);
  }
  return Response.redirect(result.data.url);
}