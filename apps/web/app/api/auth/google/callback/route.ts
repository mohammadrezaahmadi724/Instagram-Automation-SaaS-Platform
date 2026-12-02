import { clientIp, sessionCookie } from '../../../../../src/auth/http';
import { completeGoogleOAuth } from '../../../../../src/auth/google-oauth';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');
  if (oauthError || !code || !state) {
    const back = new URL('/login', request.url);
    back.searchParams.set('error', encodeURIComponent('ورود با گوگل لغو شد'));
    return Response.redirect(back);
  }
  const ua = request.headers.get('user-agent');
  const result = await completeGoogleOAuth(code, state, {
    ip: clientIp(request),
    ...(ua ? { userAgent: ua } : {}),
  });
  const back = new URL(result.ok ? result.data.redirect : '/login', request.url);
  if (!result.ok) {
    back.searchParams.set('error', encodeURIComponent(result.error));
    return Response.redirect(back);
  }
  if (!result.data.token) {
    return Response.redirect(back);
  }
  const response = Response.redirect(back);
  response.headers.append('set-cookie', sessionCookie(result.data.token, result.data.maxAge));
  return response;
}