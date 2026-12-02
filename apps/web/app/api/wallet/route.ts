import { jsonError, readCookie } from '../../../src/auth/http';
import { currentProfile } from '../../../src/auth/service';
import { walletOverview } from '../../../src/wallet/service';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const data = await walletOverview(profile.data.workspace.id);
  return Response.json(data);
}