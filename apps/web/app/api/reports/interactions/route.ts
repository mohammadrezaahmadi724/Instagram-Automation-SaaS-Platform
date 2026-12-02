import { jsonError, readCookie } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';
import { interactionReport } from '../../../../src/reports/service';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const url = new URL(request.url);
  const from = url.searchParams.get('from') ?? '';
  const to = url.searchParams.get('to') ?? '';
  const report = await interactionReport(profile.data.workspace.id, from, to);
  if (!report.ok) return jsonError(report.error, 400);
  return Response.json(report.data);
}