import { cookies } from 'next/headers';
import { formatJalali } from '@directora/core';
import { listSessionsForUser, loadSession } from '../../../../src/auth/service';
import { userAgentLabel } from '../../../../src/auth/user-agent-label';
import { loadUserPhoneSummary } from '../../../../src/auth/phone-link-service';
import { SettingsSecurity } from '../settings-security';
import { UserPhoneSection } from './user-phone-section';
import { UserTotpSection } from './user-totp-section';
import { totpStatus } from '../../../../src/auth/totp-service';

export default async function SettingsSecurityPage() {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  const initialSessions =
    session && token
      ? (await listSessionsForUser(session.userId, token)).map((row) => ({
          id: row.id,
          device: userAgentLabel(row.userAgent),
          createdAtFa: formatJalali(new Date(row.createdAt)),
          isCurrent: row.isCurrent,
        }))
      : [];
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <h1 className="text-3xl font-bold">امنیت و دستگاه‌ها</h1>
      <p className="text-sm text-muted">موبایل، احراز هویت دو مرحله‌ای و نشست‌های فعال.</p>
      {session ? (
        <UserPhoneSection initial={(await loadUserPhoneSummary(session.userId)) ?? { verified: false, masked: null }} />
      ) : null}
      {session ? <UserTotpSection initial={(await totpStatus(session.userId)) ?? { enabled: false, mandatory: false, unusedBackupCodes: 0 }} /> : null}
      <SettingsSecurity initialSessions={initialSessions} />
    </div>
  );
}