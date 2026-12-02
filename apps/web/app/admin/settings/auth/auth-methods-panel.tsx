'use client';

import { Button, FormField, Input, Switch } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';
import type { AuthMethodsSetting } from '@directora/core';

export function AuthMethodsPanel({ initial }: { initial: AuthMethodsSetting & { readiness?: Record<string, string> } }) {
  const router = useRouter();
  const [methods, setMethods] = useState<AuthMethodsSetting>(initial);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [otpOffConfirm, setOtpOffConfirm] = useState('');

  async function save() {
    setPending(true);
    setError('');
    if (!methods.phoneOtp.enabled && otpOffConfirm.trim() !== 'تأیید') {
      setError('برای خاموش کردن ورود پیامکی عبارت «تأیید» را تایپ کنید');
      setPending(false);
      return;
    }
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/auth-methods', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify(methods),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6">
      <p className="text-sm text-muted">روش‌ها فقط ورود را کنترل می‌کنند؛ حساب‌های موجود حذف نمی‌شوند.</p>
      <MethodRow
        title="ورود با موبایل (OTP)"
        enabled={methods.phoneOtp.enabled}
        onChange={(enabled) => {
          setMethods({ ...methods, phoneOtp: { enabled } });
          if (enabled) setOtpOffConfirm('');
        }}
      />
      {!methods.phoneOtp.enabled ? (
        <FormField id="otp-off" label="تأیید خاموش‌کردن OTP" description="عبارت «تأیید» را وارد کنید">
          {(field) => (
            <Input
              {...field}
              value={otpOffConfirm}
              onChange={(e) => setOtpOffConfirm(e.target.value)}
              autoComplete="off"
            />
          )}
        </FormField>
      ) : null}
      <MethodRow
        title="ورود با ایمیل و رمز"
        enabled={methods.emailPassword.enabled}
        onChange={(enabled) =>
          setMethods({
            ...methods,
            emailPassword: { ...methods.emailPassword, enabled },
          })
        }
      />
      <MethodRow
        title="ثبت‌نام با ایمیل"
        enabled={methods.emailPassword.signupEnabled}
        onChange={(signupEnabled) =>
          setMethods({
            ...methods,
            emailPassword: { ...methods.emailPassword, signupEnabled },
          })
        }
      />
      <MethodRow
        title="ورود با گوگل"
        enabled={methods.googleOAuth.enabled}
        onChange={(enabled) => setMethods({ ...methods, googleOAuth: { enabled } })}
      />
      {!methods.googleOAuth.enabled ? null : (
        <p className="text-xs text-muted">
          نیازمند متغیرهای env: <span dir="ltr">GOOGLE_CLIENT_ID</span> و{' '}
          <span dir="ltr">GOOGLE_CLIENT_SECRET</span>
        </p>
      )}
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="button" loading={pending} onClick={() => void save()}>
        ذخیره
      </Button>
    </div>
  );
}

function MethodRow({
  title,
  enabled,
  onChange,
}: {
  title: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
      <p className="font-medium">{title}</p>
      <Switch checked={enabled} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}