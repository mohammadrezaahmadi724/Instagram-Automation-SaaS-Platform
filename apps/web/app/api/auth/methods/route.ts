import { publicAuthMethods, readAuthMethods } from '../../../../src/auth/auth-methods';

export const dynamic = 'force-dynamic';

export async function GET() {
  const methods = await readAuthMethods();
  return Response.json(publicAuthMethods(methods), {
    headers: { 'Cache-Control': 'public, max-age=15' },
  });
}