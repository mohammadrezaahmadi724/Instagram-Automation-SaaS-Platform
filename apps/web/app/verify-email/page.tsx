'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function VerifyEmailPage() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    setError('');
    const response = await fetch('/api/auth/email/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'تأیید ممکن نشد');
      return;
    }
    setVerified(true);
  }

  if (verified) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-bold">ایمیل تأیید شد</h1>
        <Link href="/login" className="text-link">
          ورود به دایرکتورا
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">تأیید ایمیل</h1>
      <p className="text-muted">برای فعال‌سازی حساب، تأیید را بزنید.</p>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        disabled={pending || !token}
        className="min-h-11 rounded-md bg-accent px-4 text-accent-foreground disabled:opacity-50"
        onClick={() => void confirm()}
      >
        تأیید ایمیل
      </button>
    </main>
  );
}