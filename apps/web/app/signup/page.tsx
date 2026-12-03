'use client';

import { FormField, Input } from '@directora/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function SignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [onboarding, setOnboarding] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function submit() {
    setError('');
    if (password !== password2) {
      setError('تکرار رمز با رمز عبور یکسان نیست');
      return;
    }
    if (!termsAccepted) {
      setError('پذیرش قوانین و حریم خصوصی لازم است');
      return;
    }
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        displayName,
        email,
        password,
        onboardingOptIn: onboarding,
        marketingOptIn: marketing,
        termsAccepted: true,
      }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string; pendingVerification?: boolean };
    if (!response.ok) {
      setError(body.error ?? 'ثبت‌نام ممکن نشد');
      return;
    }
    setDone(true);
    if (!body.pendingVerification) router.push('/login');
  }

  if (done) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-bold">ثبت‌نام ثبت شد</h1>
        <p className="text-muted">ایمیل تأیید را بررسی کنید، سپس وارد شوید.</p>
        <Link href="/login" className="text-link">
          رفتن به ورود
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">ثبت‌نام در دایرکتورا</h1>
      <FormField id="name" label="نام نمایشی">
        {(field) => <Input {...field} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />}
      </FormField>
      <FormField id="email" label="ایمیل">
        {(field) => (
          <bdi dir="ltr">
            <Input {...field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </bdi>
        )}
      </FormField>
      <FormField id="password" label="رمز عبور">
        {(field) => (
          <Input {...field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
      </FormField>
      <FormField id="password2" label="تکرار رمز عبور">
        {(field) => (
          <Input {...field} type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} />
        )}
      </FormField>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={onboarding} onChange={(e) => setOnboarding(e.target.checked)} />
        <span>ایمیل‌های آموزش شروع کار را دریافت کنم (قابل لغو)</span>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
        <span>دریافت اخبار و پیشنهادهای دایرکتورا</span>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={termsAccepted}
          onChange={(e) => setTermsAccepted(e.target.checked)}
        />
        <span>
          <Link href="/terms" className="text-link">
            قوانین
          </Link>
          ،{' '}
          <Link href="/privacy" className="text-link">
            حریم خصوصی
          </Link>{' '}
          و{' '}
          <Link href="/refund-policy" className="text-link">
            شرایط خرید
          </Link>{' '}
          را می‌پذیرم.
        </span>
      </label>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => void submit()}
        className="min-h-11 rounded-md bg-accent px-4 text-accent-foreground"
      >
        ثبت‌نام
      </button>
      <p className="text-sm text-muted">
        <Link href="/terms" className="text-link">
          شرایط
        </Link>{' '}
        ·{' '}
        <Link href="/privacy" className="text-link">
          حریم خصوصی
        </Link>
      </p>
    </main>
  );
}