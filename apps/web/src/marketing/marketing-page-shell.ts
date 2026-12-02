import { cookies } from 'next/headers';
import { loadSession } from '../auth/service';
import { loadSiteHeaderForRender } from './header-service';

export async function loadMarketingSiteHeader() {
  return loadSiteHeaderForRender(process.env.DATABASE_URL, { previewDraft: false });
}

export async function loadMarketingLoggedIn(): Promise<boolean> {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  if (!token) return false;
  const session = await loadSession(token);
  return Boolean(session);
}