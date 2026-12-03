import { cookies } from 'next/headers';
import { loadSession } from '../auth/service';
import { loadPublicSiteContext } from './public-site-context';

export async function loadMarketingPageProps() {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  const publicSite = await loadPublicSiteContext(process.env.DATABASE_URL);
  return {
    loggedIn: Boolean(session),
    publicSite,
  };
}