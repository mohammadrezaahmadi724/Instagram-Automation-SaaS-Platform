'use client';

import { toPersianDigits } from '@directora/core';
import { Button, FormField, Input } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { fetchCsrfToken, postWithCsrf } from './client-auth';
import { TotpQrCode } from './totp-qr-code';

type Mode = 'setup' | 'verify' | 'backup' | 'manage';

export function TotpSecurityPanel({
  initialMode,
  mandatory,
}: {
  initialMode: 'setup' | 'verify' | 'manage';
  mandatory?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [secret, setSecret] = useState('');
  const [otpauthUri, setOtpauthUri] = useState('');
  const [code, setCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [backupAck, setBackupAck] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function copySecret() {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
    } catch {
      /* ignore */
    }
  }

  function downloadBackupCodes() {
    const body = backupCodes.join('\n');
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'directora-totp-backup-codes.txt';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function copyBackupCodes() {
    try {
      await navigator.clipboard.writeText(backupCodes.join('\n'));
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (mode !== 'setup') return;
    setPending(true);
    void postWithCsrf('/api/auth/totp/setup', {})
      .then(async (response) => {
        const body = (await response.json().catch(() => ({}))) as {
          secret?: string;
          otpauthUri?: string;
          error?: string;
        };
        setPending(false);
        if (!response.ok) {
          setError(body.error ?? 'راه‌اندازی ممکن نشد');
          return;
        }
        setSecret(body.secret ?? '');
        setOtpauthUri(body.otpauthUri ?? '');
      })
      .catch(() => {
        setPending(false);
        setError('راه‌اندازی ممکن نشد');
      });
  }, [mode]);

  async function confirmSetup() {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/auth/totp/confirm', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ code }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as {
      backupCodes?: string[];
      error?: string;
    };
    if (!response.ok) {
      setError(body.error ?? 'تأیید ممکن نشد');
      return;
    }
    setBackupCodes(body.backupCodes ?? []);
    setMode('backup');
  }

  async function verifySession() {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/auth/totp/verify', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ code }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'کد درست نیست');
      return;
    }
    router.replace(mandatory ? '/admin' : '/app/settings/security');
    router.refresh();
  }

  async function disableTotp() {
    if (mandatory) return;
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/auth/totp/disable', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ code }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'غیرفعال‌سازی ممکن نشد');
      return;
    }
    router.refresh();
  }

  if (mode === 'backup') {
    return (
      <div className="rounded-lg border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold">کدهای بازیابی</h2>
        <p className="mt-2 text-sm text-muted">هر کد فقط یک‌بار قابل استفاده است. در جای امن ذخیره کنید.</p>
        <ul className="mt-4 grid gap-2 font-mono text-sm" dir="ltr">
          {backupCodes.map((row) => (
            <li key={row} className="rounded border border-border px-3 py-2">
              {row}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => void copyBackupCodes()}>
            کپی همهٔ کدها
          </Button>
          <Button type="button" variant="secondary" onClick={downloadBackupCodes}>
            دانلود فایل txt
          </Button>
        </div>
        <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={backupAck}
            onChange={(e) => setBackupAck(e.target.checked)}
            className="mt-1"
          />
          <span>کدهای بازیابی را در جای امن ذخیره کردم.</span>
        </label>
        <Button
          type="button"
          className="mt-4"
          disabled={!backupAck}
          onClick={() => router.replace(mandatory ? '/admin' : '/app/settings/security')}
        >
          ادامه
        </Button>
      </div>
    );
  }

  if (mode === 'manage') {
    return (
      <div className="rounded-lg border border-border bg-surface p-6">
        <p className="text-sm text-muted">برای غیرفعال‌سازی کد فعلی Authenticator لازم است.</p>
        <FormField id="totp-disable-code" label="کد ۶ رقمی">
          {(field) => (
            <Input
              {...field}
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              dir="ltr"
            />
          )}
        </FormField>
        {error ? (
          <p className="mt-2 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="button" variant="destructive" className="mt-4" loading={pending} onClick={() => void disableTotp()}>
          غیرفعال‌سازی
        </Button>
      </div>
    );
  }

  if (mode === 'verify') {
    return (
      <div className="rounded-lg border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold">کد احراز دومرحله‌ای</h2>
        <p className="mt-1 text-sm text-muted">کد ۶ رقمی یا یک کد بازیابی را وارد کنید.</p>
        <FormField id="totp-code" label="کد">
          {(field) => (
            <Input
              {...field}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              dir="ltr"
            />
          )}
        </FormField>
        {error ? (
          <p className="mt-2 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="button" className="mt-4" loading={pending} onClick={() => void verifySession()}>
          تأیید
        </Button>
        {!mandatory ? (
          <Button type="button" variant="destructive" className="mt-4 ms-2" loading={pending} onClick={() => void disableTotp()}>
            غیرفعال‌سازی
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-6">
      <h2 className="text-lg font-semibold">فعال‌سازی Authenticator</h2>
      <p className="mt-1 text-sm text-muted">QR را اسکن کنید یا کلید دستی را در اپ وارد کنید.</p>
      {otpauthUri ? (
        <div className="mt-4 flex flex-col items-center gap-3 rounded border border-border bg-elevated p-4">
          <TotpQrCode uri={otpauthUri} label="QR کد Authenticator" />
        </div>
      ) : null}
      {secret ? (
        <div className="mt-3 flex flex-col gap-2 text-sm">
          <span>
            کلید دستی:{' '}
            <bdi className="font-mono text-primary" dir="ltr">
              {secret}
            </bdi>
          </span>
          <Button type="button" variant="secondary" onClick={() => void copySecret()}>
            کپی کلید
          </Button>
        </div>
      ) : null}
      <FormField id="totp-setup-code" label={`کد ${toPersianDigits('6')} رقمی`}>
        {(field) => (
          <Input
            {...field}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            dir="ltr"
          />
        )}
      </FormField>
      {error ? (
        <p className="mt-2 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="button" className="mt-4" loading={pending} onClick={() => void confirmSetup()}>
        فعال‌سازی
      </Button>
    </div>
  );
}