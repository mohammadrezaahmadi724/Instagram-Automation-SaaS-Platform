import { cookies } from 'next/headers';
import { mockInstagramToolsEnabled } from '../../../src/auth/runtime-env';
import { loadSession } from '../../../src/auth/service';
import { roleAtLeast } from '../../../src/auth/roles';
import { appUrlUsesHttps, resolveAppUrl } from '../../../src/admin/meta-status';
import { metaOAuthReady } from '../../../src/integrations/meta-config';
import { listAccounts } from '../../../src/instagram/queries';
import { requireProfile } from '../../../src/panel/queries';
import { InstagramPanel } from './instagram-panel';

const notices: Record<string, string> = {
  connected: 'حساب اینستاگرام وصل شد.',
  professional: 'فقط حساب حرفه‌ای بیزنس یا کریتور پذیرفته می‌شود.',
  taken: 'این حساب به فضای کاری دیگری متصل است.',
  failed: 'اتصال انجام نشد.',
  webhook:
    'حساب وصل شد، ولی دریافت کامنت و پیام هنوز فعال نشد. اتصال را قطع کنید و دوباره وصل کنید. اگر دوباره رخ داد با پشتیبانی تماس بگیرید.',
};

export default async function InstagramPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const profile = await requireProfile();
  const params = await searchParams;
  const accounts = await listAccounts(profile.workspace.id);
  const notice = params.connected === '1' ? notices.connected : (notices[params.error ?? ''] ?? '');
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = await loadSession(token);
  const showMetaGuideLink = Boolean(session?.user.isSuperAdmin);
  const oauthReady = await metaOAuthReady();
  const https = appUrlUsesHttps(resolveAppUrl());
  const connectReady = oauthReady && https;
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-bold">حساب‌های اینستاگرام</h1>
      <InstagramPanel
        accounts={accounts.map((account) => ({
          id: account.id,
          username: account.username,
          name: account.name,
          followersCount: account.followersCount,
          status: account.status,
          tokenExpiresAt: account.tokenExpiresAt?.toISOString() ?? null,
        }))}
        metaConfigured={connectReady}
        metaPending={oauthReady && !https}
        mockMode={mockInstagramToolsEnabled()}
        canManage={roleAtLeast(profile.workspace.role, 'ADMIN')}
        showMetaGuideLink={showMetaGuideLink}
        notice={notice ?? ''}
      />
    </div>
  );
}
