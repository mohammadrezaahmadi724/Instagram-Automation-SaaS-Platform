'use client';

import { formatRelativeTime } from '@directora/core';
import { Button, EmptyState } from '@directora/ui';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { postWithCsrf } from '../../../src/auth/client-auth';

type Item = {
  id: string;
  titleFa: string;
  bodyFa: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export function NotificationsList() {
  const [items, setItems] = useState<Item[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    const response = await fetch('/api/notifications');
    const body = (await response.json().catch(() => null)) as { items?: Item[] } | null;
    if (!response.ok || !body?.items) {
      setStatus('error');
      return;
    }
    setItems(body.items);
    setStatus(body.items.length === 0 ? 'empty' : 'ready');
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function markRead(id: string) {
    await postWithCsrf(`/api/notifications/${id}/read`, {});
    setItems((prev) =>
      prev.map((row) => (row.id === id ? { ...row, readAt: new Date().toISOString() } : row)),
    );
  }

  async function markAll() {
    await postWithCsrf('/api/notifications/read-all', {});
    await load();
  }

  if (status === 'loading') return <p className="text-sm text-muted">در حال بارگذاری…</p>;
  if (status === 'error') {
    return <EmptyState kind="filter" title="خطا" description="بارگذاری اعلان‌ها ممکن نشد." />;
  }
  if (status === 'empty') {
    return (
      <EmptyState
        kind="first-use"
        title="اعلانی نیست"
        description="وقتی فیش تأیید شود یا رویداد مهم رخ دهد، اینجا نمایش داده می‌شود."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Button type="button" variant="outline" size="sm" className="self-end" onClick={() => void markAll()}>
        همه را خوانده‌شده کن
      </Button>
      <ul className="flex flex-col gap-2">
        {items.map((row) => (
          <li
            key={row.id}
            className={`rounded-lg border border-border px-4 py-3 ${row.readAt ? 'bg-surface opacity-80' : 'bg-surface-sunken'}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{row.titleFa}</p>
                <p className="mt-1 text-sm text-muted">{row.bodyFa}</p>
                <p className="mt-1 text-xs text-muted">{formatRelativeTime(new Date(row.createdAt))}</p>
              </div>
              <div className="flex gap-2">
                {row.href ? (
                  <Link href={row.href} className="text-sm text-link">
                    مشاهده
                  </Link>
                ) : null}
                {!row.readAt ? (
                  <button
                    type="button"
                    className="text-sm text-link"
                    onClick={() => void markRead(row.id)}
                  >
                    خواندم
                  </button>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}