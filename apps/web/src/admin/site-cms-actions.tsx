'use client';

import { Button } from '@directora/ui';
import Link from 'next/link';
import { fetchCsrfToken } from '../auth/client-auth';

export function SiteCmsPreviewLink({ href = '/?cms_preview=1' }: { href?: string }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm font-semibold"
    >
      پیش‌نمایش پیش‌نویس
    </Link>
  );
}

export function SiteCmsPublishButton({
  publishUrl,
  onPublished,
  pending,
  setPending,
}: {
  publishUrl: string;
  onPublished: () => void;
  pending: boolean;
  setPending: (value: boolean) => void;
}) {
  async function publish() {
    setPending(true);
    const csrf = await fetchCsrfToken();
    if (!csrf) {
      setPending(false);
      return;
    }
    await fetch(publishUrl, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'x-csrf-token': csrf },
    });
    setPending(false);
    onPublished();
  }
  return (
    <Button type="button" variant="secondary" loading={pending} onClick={() => void publish()}>
      انتشار
    </Button>
  );
}