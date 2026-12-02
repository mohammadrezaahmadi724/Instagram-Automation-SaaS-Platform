import { jsonError, readCookie } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';
import { listContacts } from '../../../../src/contacts/service';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const result = await listContacts(profile.data.workspace.id, {
    page: '1',
    pageSize: '500',
    q: '',
  });
  const header = 'name,instagram_username,phone,tags,notes\n';
  const lines = result.rows.map((row) => {
    const tags = row.tags.join('|');
    return [
      row.displayName ?? '',
      row.instagramUsername ?? '',
      row.phoneE164 ?? '',
      tags,
      (row.notes ?? '').replace(/\n/g, ' '),
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(',');
  });
  const bom = '\uFEFF';
  return new Response(bom + header + lines.join('\n'), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="contacts.csv"',
    },
  });
}