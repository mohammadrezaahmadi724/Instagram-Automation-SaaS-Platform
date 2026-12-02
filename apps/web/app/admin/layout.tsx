import { NoPermissionState } from '@directora/ui';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { jetbrainsMono } from '../fonts/local-fonts';
import { loadSession } from '../../src/auth/service';
import { AdminShell } from './admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = await loadSession(token);
  if (!session) {
    if (token) redirect('/api/auth/clear-session');
    redirect('/login?callback=/admin');
  }
  const pathname = (await headers()).get('x-pathname') ?? '';
  const securityRoute = pathname.startsWith('/admin/security');
  if (session.user.isSuperAdmin && !securityRoute) {
    if (!session.user.totpEnabledAt) redirect('/admin/security/totp');
    if (!session.totpVerifiedAt) redirect('/admin/security/totp?step=verify');
  }
  if (!session.user.isSuperAdmin) {
    return (
      <div className={jetbrainsMono.variable}>
        <main className="mx-auto flex min-h-screen max-w-xl items-center p-6">
          <NoPermissionState
            title="اجازه ورود به پنل مدیریت را ندارید"
            description="این بخش فقط برای مدیر پلتفرم است."
          />
        </main>
      </div>
    );
  }
  if (securityRoute) {
    return <div className={jetbrainsMono.variable}>{children}</div>;
  }
  return (
    <div className={jetbrainsMono.variable}>
      <AdminShell
        user={{
          displayName: session.user.displayName,
          phoneE164: session.user.phoneE164,
          email: session.user.email,
        }}
      >
        {children}
      </AdminShell>
    </div>
  );
}
