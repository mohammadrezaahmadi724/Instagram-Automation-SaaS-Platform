'use client';

import { FormField, Input } from '@directora/ui';
import Link from 'next/link';
import { useState } from 'react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  async function submit() {
    const response = await fetch('/api/auth/password/forgot', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const body = (await response.json().catch(() => ({}))) as { message?: string };
    setMessage(body.message ?? 'اگر این ایمیل ثبت شده باشد، لینک ارسال می‌شود');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">بازیابی رمز عبور</h1>
      <FormField id="email" label="ایمیل">
        {(field) => (
          <bdi dir="ltr">
            <Input {...field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </bdi>
        )}
      </FormField>
      {message ? <p className="text-sm text-muted">{message}</p> : null}
      <button
        type="button"
        className="min-h-11 rounded-md bg-accent px-4 text-accent-foreground"
        onClick={() => void submit()}
      >
        ارسال لینک
      </button>
      <Link href="/login" className="text-sm text-link">
        بازگشت به ورود
      </Link>
    </main>
  );
}