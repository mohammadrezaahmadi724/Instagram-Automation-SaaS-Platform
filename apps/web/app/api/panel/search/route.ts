import { jsonError, readCookie } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';
import { panelSearch } from '../../../../src/contacts/service';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const q = new URL(request.url).searchParams.get('q') ?? '';
  const result = await panelSearch(profile.data.workspace.id, q);
  return Response.json({
    items: [
      ...result.contacts.map((c) => ({
        href: `/app/contacts?q=${encodeURIComponent(c.displayName ?? c.instagramUsername ?? '')}`,
        label: c.displayName || c.instagramUsername || c.phoneE164 || 'مخاطب',
        group: 'مخاطبین',
        keywords: [c.phoneE164, c.instagramUsername].filter(Boolean).join(' '),
      })),
      ...result.rules.map((r) => ({
        href: `/app/automations/${r.id}`,
        label: r.name,
        group: 'دستورها',
        keywords: r.keywords.join(' '),
      })),
    ],
  });
}