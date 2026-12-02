import { cookies } from 'next/headers';
import { loadSession } from '../../../../src/auth/service';
import { totpStatus } from '../../../../src/auth/totp-service';
import { AdminTotpPanel } from './admin-totp-panel';

export default async function AdminTotpPage() {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  const status = session ? await totpStatus(session.userId) : null;
  const mode = status?.enabled ? ('verify' as const) : ('setup' as const);
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">احراز دومرحله‌ای مدیر</h1>
      <p className="text-sm text-muted">
        برای ورود به پنل مدیریت، Google Authenticator یا Authy الزامی است.
      </p>
      <AdminTotpPanel initialMode={mode} mandatory />
    </main>
  );
}