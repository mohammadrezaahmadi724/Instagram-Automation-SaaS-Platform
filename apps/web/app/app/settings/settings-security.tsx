'use client';

import { Button, ConfirmDialog } from '@directora/ui';
import { toPersianDigits } from '@directora/core';
import { useCallback, useState } from 'react';
import { deleteWithCsrf, postWithCsrf } from '../../../src/auth/client-auth';

export type SessionRow = {
  id: string;
  device: string;
  createdAtFa: string;
  isCurrent: boolean;
};

export function SettingsSecurity({ initialSessions }: { initialSessions: SessionRow[] }) {
  const [sessions, setSessions] = useState<SessionRow[]>(initialSessions);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setError('');
    const response = await fetch('/api/auth/sessions', { credentials: 'same-origin' });
    if (!response.ok) {
      setError('بارگذاری نشست‌ها ممکن نشد');
      return;
    }
    const body = (await response.json()) as { sessions: SessionRow[] };
    setSessions(body.sessions);
  }, []);

  async function revokeSession(id: string) {
    setBusy(true);
    const response = await deleteWithCsrf(`/api/auth/sessions/${id}`);
    setBusy(false);
    const body = (await response.json().catch(() => ({}))) as { signedOut?: boolean; error?: string };
    if (!response.ok) {
      setError(body.error ?? 'خروج از این دستگاه ممکن نشد');
      return;
    }
    if (body.signedOut) {
      window.location.replace('/login');
      return;
    }
    await reload();
  }

  async function logoutAll() {
    setBusy(true);
    const response = await postWithCsrf('/api/auth/logout-all');
    setBusy(false);
    if (!response.ok) {
      setError('خروج از همه دستگاه‌ها ممکن نشد');
      return;
    }
    window.location.replace('/login');
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6">
      <div>
        <h2 className="text-lg font-semibold">امنیت و نشست‌ها</h2>
        <p className="mt-1 text-sm text-muted">نشست‌های فعال ورود به حساب شما</p>
      </div>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {sessions.length === 0 ? (
        <p className="text-sm text-muted">نشست فعالی ثبت نشده است.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {sessions.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border px-4 py-3"
            >
              <div>
                <p className="font-medium">{row.device}</p>
                <p className="text-sm text-muted">ورود: {row.createdAtFa}</p>
                {row.isCurrent ? (
                  <p className="text-xs text-primary">همین دستگاه</p>
                ) : null}
              </div>
              {!row.isCurrent ? (
                <Button type="button" variant="outline" disabled={busy} onClick={() => void revokeSession(row.id)}>
                  خروج این دستگاه
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        trigger={
          <Button type="button" variant="destructive" disabled={busy}>
            خروج از همه دستگاه‌ها
          </Button>
        }
        title="خروج از همه دستگاه‌ها"
        consequence={`از ${toPersianDigits(String(sessions.length))} نشست فعال خارج می‌شوید و باید دوباره وارد شوید.`}
        confirmLabel="تأیید خروج"
        loading={busy}
        onConfirm={() => void logoutAll()}
      />
    </section>
  );
}