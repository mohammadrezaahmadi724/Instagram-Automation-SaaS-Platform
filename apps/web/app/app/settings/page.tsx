import { formatJalali } from '@directora/core';
import { cookies } from 'next/headers';
import { listSessionsForUser, loadSession } from '../../../src/auth/service';
import { userAgentLabel } from '../../../src/auth/user-agent-label';
import { roleAtLeast } from '../../../src/auth/roles';
import { requireProfile } from '../../../src/panel/queries';
import { SettingsForm } from './settings-form';
import { SettingsSecurity } from './settings-security';

export default async function SettingsPage() {
  const profile = await requireProfile();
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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-bold">تنظیمات</h1>
      <SettingsForm
        workspaceName={profile.workspace.name}
        displayName={profile.user.displayName ?? ''}
        canEditWorkspace={roleAtLeast(profile.workspace.role, 'ADMIN')}
      />
      <SettingsSecurity initialSessions={initialSessions} />
    </div>
  );
}
