'use client';

import { toPersianDigits } from '@directora/core';
import { Icon } from '@directora/ui';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

export function NotificationBell() {
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications?summary=1', { credentials: 'same-origin' });
      if (!response.ok) return;
      const body = (await response.json()) as { unread?: number };
      if (body.unread !== undefined) setUnread(body.unread);
    } catch {
      setUnread(0);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void refresh();
    });
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, 60_000);
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  return (
    <Link
      href="/app/notifications"
      aria-label="اعلان‌ها"
      className="relative inline-flex size-11 items-center justify-center rounded-md border border-border bg-surface hover:bg-surface-sunken"
    >
      <Icon name="notifications" size={18} />
      {unread > 0 ? (
        <span className="absolute -start-1 -top-1 flex size-5 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-danger-foreground">
          {toPersianDigits(String(Math.min(unread, 9)))}
          {unread > 9 ? '+' : ''}
        </span>
      ) : null}
    </Link>
  );
}