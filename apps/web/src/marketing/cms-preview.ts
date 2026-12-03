import { cookies } from 'next/headers';
import { loadSession } from '../auth/service';

export async function cmsPreviewDraft(searchParams: { cms_preview?: string }) {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  return searchParams.cms_preview === '1' && Boolean(session?.user.isSuperAdmin);
}