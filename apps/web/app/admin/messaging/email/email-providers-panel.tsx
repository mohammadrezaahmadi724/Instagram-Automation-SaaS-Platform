'use client';

import { Button, FormField, Input, Switch } from '@directora/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

type Provider = {
  id: string;
  adapter: string;
  label: string;
  isActive: boolean;
  priority: number;
  fromEmail: string;
  fromName: string | null;
  lastTestAt: string | null;
  lastTestOk: boolean | null;
  verifiedAt: string | null;
  hasCredentials: boolean;
  implemented: boolean;
};

export function EmailProvidersPanel({
  initial,
  catalog,
}: {
  initial: Provider[];
  catalog: { id: string; label: string; implemented: boolean }[];
}) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [adapter, setAdapter] = useState('smtp');
  const [label, setLabel] = useState('SMTP');
  const [fromEmail, setFromEmail] = useState('');
  const [host, setHost] = useState('smtp.gmail.com');
  const [port, setPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [pending, setPending] = useState(false);

  async function createProvider() {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/email/providers', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({
        adapter,
        label,
        isActive: true,
        fromEmail,
        settingsJson: { host, port: Number(port), secure: Number(port) === 465 },
        credentials: adapter === 'smtp' ? { user: smtpUser, pass: smtpPass } : {},
      }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    setSmtpPass('');
    router.refresh();
  }

  async function toggleActive(item: Provider, active: boolean) {
    const csrf = await fetchCsrfToken();
    await fetch(`/api/admin/email/providers/${item.id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ label: item.label, isActive: active, fromEmail: item.fromEmail }),
    });
    router.refresh();
  }

  async function sendTest(id: string) {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch(`/api/admin/email/providers/${id}/test`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ to: testEmail }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ارسال آزمایشی ناموفق بود');
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="font-semibold">افزودن درگاه</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <FormField id="adapter" label="نوع">
            {(field) => {
              const { id, invalid, 'aria-describedby': ariaDescribedBy } = field;
              return (
              <select
                id={id}
                aria-describedby={ariaDescribedBy}
                aria-invalid={invalid || undefined}
                className="w-full rounded-md border border-border bg-surface px-3 py-2"
                value={adapter}
                onChange={(e) => setAdapter(e.target.value)}
              >
                {catalog.map((item) => (
                  <option key={item.id} value={item.id} disabled={!item.implemented}>
                    {item.label}
                  </option>
                ))}
              </select>
              );
            }}
          </FormField>
          <FormField id="label" label="عنوان">
            {(field) => <Input {...field} value={label} onChange={(e) => setLabel(e.target.value)} />}
          </FormField>
          <FormField id="fromEmail" label="ایمیل فرستنده">
            {(field) => (
              <Input {...field} value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} dir="ltr" />
            )}
          </FormField>
          {adapter === 'smtp' ? (
            <>
              <FormField id="host" label="هاست SMTP">
                {(field) => <Input {...field} value={host} onChange={(e) => setHost(e.target.value)} dir="ltr" />}
              </FormField>
              <FormField id="port" label="پورت">
                {(field) => <Input {...field} value={port} onChange={(e) => setPort(e.target.value)} dir="ltr" />}
              </FormField>
              <FormField id="smtpUser" label="نام کاربری">
                {(field) => (
                  <Input {...field} value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} dir="ltr" />
                )}
              </FormField>
              <FormField id="smtpPass" label="رمز">
                {(field) => (
                  <Input
                    {...field}
                    type="password"
                    value={smtpPass}
                    onChange={(e) => setSmtpPass(e.target.value)}
                    dir="ltr"
                  />
                )}
              </FormField>
            </>
          ) : null}
        </div>
        <Button className="mt-4" disabled={pending} onClick={() => void createProvider()}>
          ذخیره
        </Button>
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="font-semibold">درگاه‌های ثبت‌شده</h2>
        <ul className="mt-4 flex flex-col gap-3">
          {initial.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <p className="font-medium">
                  {item.label} ({item.adapter})
                </p>
                <p className="text-xs text-muted" dir="ltr">
                  {item.fromEmail}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={item.isActive} onCheckedChange={(v) => void toggleActive(item, v)} />
                <Button variant="secondary" disabled={pending || !testEmail} onClick={() => void sendTest(item.id)}>
                  ارسال ایمیل تست
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4">
        <FormField id="testEmail" label="ایمیل تست">
          {(field) => (
            <Input {...field} value={testEmail} onChange={(e) => setTestEmail(e.target.value)} dir="ltr" />
          )}
        </FormField>
        </div>
      </section>
      <Link href="/admin/messaging/email/logs" className="text-link text-sm">
        مشاهده لاگ ارسال
      </Link>
    </div>
  );
}