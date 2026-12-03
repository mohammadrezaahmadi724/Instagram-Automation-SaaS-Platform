import { NextResponse, type NextRequest } from 'next/server';
import { cspHeadersForRequest, newCspNonce } from './src/security/content-security-policy';

function safeCallback(value: string) {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/app';
  return value;
}

function applyCsp(response: NextResponse, nonce: string) {
  for (const header of cspHeadersForRequest(nonce)) {
    response.headers.set(header.name, header.value);
  }
}

function nextWithNonce(request: NextRequest, nonce: string, pathname: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', pathname);
  requestHeaders.set('x-nonce', nonce);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  applyCsp(response, nonce);
  return response;
}

export function middleware(request: NextRequest) {
  const nonce = newCspNonce();
  const token = request.cookies.get('directora_session')?.value;
  const { pathname } = request.nextUrl;

  if ((pathname.startsWith('/app') || pathname.startsWith('/admin')) && !token) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('callback', safeCallback(pathname));
    const response = NextResponse.redirect(url);
    applyCsp(response, nonce);
    return response;
  }
  if (
    pathname === '/login' &&
    token &&
    request.nextUrl.searchParams.get('session') !== 'cleared'
  ) {
    const response = NextResponse.redirect(new URL('/app', request.url));
    applyCsp(response, nonce);
    return response;
  }

  return nextWithNonce(request, nonce, pathname);
}

export const config = {
  matcher: [
    {
      source:
        '/((?!api|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|webp|gif|woff2?)).*)',
    },
  ],
};