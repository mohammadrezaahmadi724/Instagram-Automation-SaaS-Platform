'use client';

import { Button } from '@directora/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

type Message = {
  id: string;
  name: string;
  contact: string;
  subject: string;
  body: string;
  status: 'NEW' | 'ANSWERED';
  createdAt: string;
};

export function ContactMessagesPanel({
  initial,
}: {
  initial: { messages: Message[]; total: number; page: number };
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  async function setStatus(id: string, status: 'NEW' | 'ANSWERED') {
    setPending(id);
    const csrf = await fetchCsrfToken();
    await fetch('/api/admin/contact-messages', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ id, status }),
    });
    setPending(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {initial.messages.map((row) => (
        <article key={row.id} className="rounded-lg border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              {row.subject} — {row.name}
            </h2>
            <span className="text-xs text-muted">{new Date(row.createdAt).toLocaleString('fa-IR')}</span>
          </div>
          <p className="mt-2 text-sm text-muted">
            تماس: <bdi dir="ltr">{row.contact}</bdi>
          </p>
          <p className="mt-3 whitespace-pre-wrap text-sm">{row.body}</p>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-sm">وضعیت: {row.status === 'NEW' ? 'جدید' : 'پاسخ داده شد'}</span>
            {row.status === 'NEW' ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={pending === row.id}
                onClick={() => void setStatus(row.id, 'ANSWERED')}
              >
                علامت به‌عنوان پاسخ داده شد
              </Button>
            ) : null}
          </div>
        </article>
      ))}
      {initial.total > initial.messages.length ? (
        <div className="flex gap-2">
          {initial.page > 1 ? (
            <Link href={`/admin/crm/contact-messages?page=${initial.page - 1}`}>قبلی</Link>
          ) : null}
          {initial.page * initial.messages.length < initial.total ? (
            <Link href={`/admin/crm/contact-messages?page=${initial.page + 1}`}>بعدی</Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}