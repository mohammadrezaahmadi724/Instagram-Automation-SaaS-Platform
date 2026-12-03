'use client';

import { Button, FormField, Input, Switch } from '@directora/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

type Provider = {
  id: string;
  adapter: string;
  label: string;
  isActive: boolean;
  priority: number;
  fromEmail: string;
  fromName: string | null;
  settingsJson: unknown;
  lastTestAt: string | null;
  lastTestOk: boolean | null;
  lastTestMessageStatus: string | null;
  lastTestError: string | null;
  verifiedAt: string | null;
  hasCredentials: boolean;
  implemented: boolean;
};

function smtpSettings(item: Provider) {
  const settings =
    item.settingsJson && typeof item.settingsJson === 'object' && !Array.isArray(item.settingsJson)
      ? (item.settingsJson as Record<string, unknown>)
      : {};
  const host = typeof settings.host === 'string' ? settings.host : 'smtp.gmail.com';
  const port = typeof settings.port === 'number' ? String(settings.port) : '587';
  return { host, port };
}

function activeSmtpCount(items: Provider[]) {
  return items.filter((row) => row.isActive && row.adapter === 'smtp').length;
}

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editFromEmail, setEditFromEmail] = useState('');
  const [editHost, setEditHost] = useState('');
  const [editPort, setEditPort] = useState('');
  const [editUser, setEditUser] = useState('');
  const [editPass, setEditPass] = useState('');

  const multiActiveSmtp = useMemo(() => activeSmtpCount(initial) > 1, [initial]);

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
        isActive: false,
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
      body: JSON.stringify({ label: item.label, isActive: active, fromEmail: item.fromEmail, adapter: item.adapter }),
    });
    router.refresh();
  }

  async function saveEdit(item: Provider) {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const creds: Record<string, string> = {};
    if (item.adapter === 'smtp') {
      if (editUser.trim()) creds.user = editUser.trim();
      if (editPass) creds.pass = editPass;
    }
    const response = await fetch(`/api/admin/email/providers/${item.id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({
        adapter: item.adapter,
        label: editLabel,
        fromEmail: editFromEmail,
        settingsJson: {
          host: editHost,
          port: Number(editPort),
          secure: Number(editPort) === 465,
        },
        ...(Object.keys(creds).length > 0 ? { credentials: creds } : {}),
      }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    setEditPass('');
    setEditingId(null);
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

  function beginEdit(item: Provider) {
    const { host: h, port: p } = smtpSettings(item);
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditFromEmail(item.fromEmail);
    setEditHost(h);
    setEditPort(p);
    setEditUser('');
    setEditPass('');
    setError('');
  }

  function testStatusLabel(item: Provider) {
    if (item.lastTestOk === true) return 'موفق';
    if (item.lastTestMessageStatus === 'QUEUED' || item.lastTestMessageStatus === 'SENDING') {
      return 'در حال ارسال…';
    }
    if (item.lastTestOk === false) return 'ناموفق';
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {multiActiveSmtp ? (
        <p className="rounded-lg border border-warning bg-surface p-3 text-sm text-warning">
          بیش از یک درگاه SMTP فعال است. ورکر معمولاً درگاه با اولویت بالاتر (عدد کمتر) را برمی‌دارد.
        </p>
      ) : null}
      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="font-semibold">افزودن درگاه</h2>
        <p className="mt-1 text-xs text-muted">درگاه جدید تا زمان فعال‌سازی دستی، غیرفعال ذخیره می‌شود.</p>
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
                    autoComplete="new-password"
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
          {initial.map((item) => {
            const editing = editingId === item.id;
            const statusLabel = testStatusLabel(item);
            return (
              <li key={item.id} className="flex flex-col gap-3 border-b border-border pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {item.label} ({item.adapter})
                    </p>
                    <p className="text-xs text-muted" dir="ltr">
                      {item.fromEmail}
                    </p>
                    {item.lastTestAt ? (
                      <p className="text-xs text-muted">
                        آخرین تست: {statusLabel ?? '—'} ({new Date(item.lastTestAt).toLocaleString('fa-IR')})
                      </p>
                    ) : null}
                    {item.lastTestError ? (
                      <p className="text-xs text-danger" dir="ltr">
                        {item.lastTestError}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Switch checked={item.isActive} onCheckedChange={(v) => void toggleActive(item, v)} />
                    <Button variant="outline" onClick={() => (editing ? setEditingId(null) : beginEdit(item))}>
                      {editing ? 'بستن' : 'ویرایش'}
                    </Button>
                    <Button variant="secondary" disabled={pending || !testEmail} onClick={() => void sendTest(item.id)}>
                      ارسال ایمیل تست
                    </Button>
                  </div>
                </div>
                {editing && item.adapter === 'smtp' ? (
                  <div className="grid gap-3 border-t border-border pt-3 md:grid-cols-2">
                    <FormField id={`edit-label-${item.id}`} label="عنوان">
                      {(field) => (
                        <Input {...field} value={editLabel} onChange={(e) => setEditLabel(e.target.value)} />
                      )}
                    </FormField>
                    <FormField id={`edit-from-${item.id}`} label="ایمیل فرستنده">
                      {(field) => (
                        <Input
                          {...field}
                          value={editFromEmail}
                          onChange={(e) => setEditFromEmail(e.target.value)}
                          dir="ltr"
                        />
                      )}
                    </FormField>
                    <FormField id={`edit-host-${item.id}`} label="هاست SMTP">
                      {(field) => (
                        <Input {...field} value={editHost} onChange={(e) => setEditHost(e.target.value)} dir="ltr" />
                      )}
                    </FormField>
                    <FormField id={`edit-port-${item.id}`} label="پورت">
                      {(field) => (
                        <Input {...field} value={editPort} onChange={(e) => setEditPort(e.target.value)} dir="ltr" />
                      )}
                    </FormField>
                    <FormField id={`edit-user-${item.id}`} label="نام کاربری">
                      {(field) => (
                        <Input {...field} value={editUser} onChange={(e) => setEditUser(e.target.value)} dir="ltr" />
                      )}
                    </FormField>
                    <FormField
                      id={`edit-pass-${item.id}`}
                      label="رمز"
                      description="خالی = بدون تغییر رمز فعلی"
                    >
                      {(field) => (
                        <Input
                          {...field}
                          type="password"
                          autoComplete="new-password"
                          value={editPass}
                          onChange={(e) => setEditPass(e.target.value)}
                          dir="ltr"
                        />
                      )}
                    </FormField>
                    <div className="md:col-span-2">
                      <Button type="button" loading={pending} onClick={() => void saveEdit(item)}>
                        ذخیرهٔ تغییرات
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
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