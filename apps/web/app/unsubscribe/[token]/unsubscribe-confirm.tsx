'use client';

import { Button } from '@directora/ui';
import { useState } from 'react';

export function UnsubscribeConfirm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    setError('');
    const response = await fetch('/api/unsubscribe', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token }),
    });
  const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'لغو ممکن نشد');
      return;
    }
    setDone(true);
  }

  if (done) return <p className="text-success">عضویت لغو شد.</p>;

  return (
    <div className="flex flex-col gap-3">
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <Button onClick={() => void confirm()}>تأیید لغو عضویت</Button>
    </div>
  );
}