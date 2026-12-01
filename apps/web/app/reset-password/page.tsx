'use client';

import { FormField, Input } from '@directora/ui';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function ResetPasswordPage() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);

  async function submit() {
    setError('');
    if (password !== password2) {
      setError('تکرار رمز با رمز عبور یکسان نیست');
      return;
    }
    const response = await fetch('/api/auth/password/reset', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token, password }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'تغییر رمز ممکن نشد');
      return;
    }
    setOk(true);
  }

  if (ok) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-bold">رمز عبور به‌روز شد</h1>
        <Link href="/login" className="text-link">
          ورود با رمز جدید
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">تعیین رمز جدید</h1>
      <FormField id="password" label="رمز جدید">
        {(field) => (
          <Input {...field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
      </FormField>
      <FormField id="password2" label="تکرار رمز">
        {(field) => (
          <Input {...field} type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} />
        )}
      </FormField>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className="min-h-11 rounded-md bg-accent px-4 text-accent-foreground"
        onClick={() => void submit()}
      >
        ذخیره رمز
      </button>
    </main>
  );
}