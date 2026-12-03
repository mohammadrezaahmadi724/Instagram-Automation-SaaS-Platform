'use client';

import { toPersianDigits } from '@directora/core';
import { FormField, Input, TabContent, TabList, TabTrigger, Tabs } from '@directora/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type Methods = {
  phoneOtp: boolean;
  emailPassword: boolean;
  signupEnabled: boolean;
  googleOAuth?: boolean;
};

export function LoginForm({
  callback,
  initialMethods,
}: {
  callback: string;
  initialMethods?: Methods;
}) {
  const [methods, setMethods] = useState<Methods | null>(initialMethods ?? null);
  const [mode, setMode] = useState<'phone' | 'email'>('phone');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    void fetch('/api/auth/methods')
      .then((response) => response.json())
      .then((body: Methods) => {
        setMethods(body);
        if (!body.phoneOtp && body.emailPassword) setMode('email');
      })
      .catch(() => {
        if (!initialMethods) {
          setMethods({ phoneOtp: true, emailPassword: true, signupEnabled: true });
        }
      });
  }, [initialMethods]);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  async function sendCode() {
    setPending(true);
    setError('');
    const response = await fetch('/api/auth/otp/request', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(body.error ?? 'ارسال کد ممکن نشد');
      return;
    }
    setStep('code');
    setSeconds(60);
  }

  async function verifyCode() {
    setPending(true);
    setError('');
    const response = await fetch('/api/auth/otp/verify', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone, code }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(body.error ?? 'ورود ممکن نشد');
      return;
    }
    window.location.assign(callback);
  }

  async function loginWithEmail() {
    setPending(true);
    setError('');
    const response = await fetch('/api/auth/password/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(body.error ?? 'ایمیل یا رمز عبور درست نیست');
      return;
    }
    window.location.assign(callback);
  }

  if (!methods) {
    return <p className="text-sm text-muted">در حال بارگذاری روش‌های ورود…</p>;
  }

  const showTabs = methods.phoneOtp && methods.emailPassword;

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {showTabs ? (
        <Tabs value={mode} onValueChange={(value) => setMode(value as 'phone' | 'email')}>
          <TabList className="grid w-full grid-cols-2">
            <TabTrigger value="phone" disabled={!methods.phoneOtp}>
              ورود با موبایل
            </TabTrigger>
            <TabTrigger value="email" disabled={!methods.emailPassword}>
              ورود با ایمیل
            </TabTrigger>
          </TabList>
          <TabContent value="phone">{phoneForm()}</TabContent>
          <TabContent value="email">{emailForm()}</TabContent>
        </Tabs>
      ) : (
        <>{methods.phoneOtp ? phoneForm() : emailForm()}</>
      )}
      {methods.googleOAuth ? (
        <a
          href={`/api/auth/google/start?callback=${encodeURIComponent(callback)}`}
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium"
        >
          ورود با گوگل
        </a>
      ) : null}
      {methods.signupEnabled ? (
        <p className="text-sm text-muted">
          حساب ندارید؟{' '}
          <Link href="/signup" className="font-medium text-link underline underline-offset-2">
            ثبت‌نام
          </Link>
        </p>
      ) : null}
    </div>
  );

  function phoneForm() {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (step === 'phone') void sendCode();
          else void verifyCode();
        }}
      >
        {step === 'phone' ? (
          <FormField id="phone" label="شماره موبایل">
            {(field) => (
              <bdi dir="ltr">
                <Input
                  {...field}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="09123456789"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </bdi>
            )}
          </FormField>
        ) : (
          <FormField id="code" label="کد شش‌رقمی">
            {(field) => (
              <bdi dir="ltr">
                <Input
                  {...field}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                />
              </bdi>
            )}
          </FormField>
        )}
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-accent-foreground disabled:opacity-50"
        >
          {step === 'phone' ? 'ارسال کد' : 'ورود'}
        </button>
        {step === 'code' ? (
          <button
            type="button"
            disabled={seconds > 0 || pending}
            className="min-h-11 text-sm text-link disabled:opacity-50"
            onClick={() => void sendCode()}
          >
            {seconds > 0 ? `ارسال مجدد تا ${toPersianDigits(String(seconds))} ثانیه` : 'ارسال مجدد'}
          </button>
        ) : null}
      </form>
    );
  }

  function emailForm() {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void loginWithEmail();
        }}
      >
        <FormField id="email" label="ایمیل">
          {(field) => (
            <bdi dir="ltr">
              <Input
                {...field}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </bdi>
          )}
        </FormField>
        <FormField id="password" label="رمز عبور">
          {(field) => (
            <Input
              {...field}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-label={showPassword ? 'پنهان کردن رمز' : 'نمایش رمز'}
            />
          )}
        </FormField>
        <button
          type="button"
          className="self-start text-sm text-link"
          onClick={() => setShowPassword((value) => !value)}
        >
          {showPassword ? 'پنهان کردن رمز' : 'نمایش رمز'}
        </button>
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-accent-foreground disabled:opacity-50"
        >
          ورود
        </button>
        <Link href="/forgot-password" className="text-sm text-link">
          رمز را فراموش کرده‌اید؟
        </Link>
      </form>
    );
  }
}