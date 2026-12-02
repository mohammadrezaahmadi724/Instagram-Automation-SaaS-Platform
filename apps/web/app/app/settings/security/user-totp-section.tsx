'use client';

import { TotpSecurityPanel } from '../../../../src/auth/totp-security-panel';

export function UserTotpSection({
  initial,
}: {
  initial: { enabled: boolean; mandatory: boolean; unusedBackupCodes: number };
}) {
  if (initial.mandatory) return null;
  return (
    <section className="rounded-lg border border-border bg-surface p-6">
      <h2 className="text-lg font-semibold">احراز دومرحله‌ای (Authenticator)</h2>
      <p className="mt-1 text-sm text-muted">
        {initial.enabled
          ? `فعال — ${initial.unusedBackupCodes} کد بازیابی باقی‌مانده`
          : 'اختیاری؛ برای امنیت بیشتر حساب فعال کنید.'}
      </p>
      <div className="mt-4">
        <TotpSecurityPanel initialMode={initial.enabled ? 'manage' : 'setup'} />
      </div>
    </section>
  );
}