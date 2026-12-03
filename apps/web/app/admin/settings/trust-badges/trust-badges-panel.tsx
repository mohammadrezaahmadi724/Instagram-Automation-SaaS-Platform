'use client';

import { sanitizeTrustBadgeHtml } from '@directora/core';
import { Button, FormField, Textarea } from '@directora/ui';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

export function TrustBadgesPanel({
  initial,
}: {
  initial: { enamadHtml: string; samandehiHtml: string };
}) {
  const router = useRouter();
  const [enamadHtml, setEnamadHtml] = useState(initial.enamadHtml);
  const [samandehiHtml, setSamandehiHtml] = useState(initial.samandehiHtml);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const previewEnamad = useMemo(() => sanitizeTrustBadgeHtml(enamadHtml), [enamadHtml]);
  const previewSamandehi = useMemo(
    () => (samandehiHtml.trim() ? sanitizeTrustBadgeHtml(samandehiHtml) : { ok: true as const, html: '' }),
    [samandehiHtml],
  );

  async function save() {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/settings/trust-badges', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ enamadHtml, samandehiHtml }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    router.refresh();
  }

  return (
    <div className="grid max-w-4xl gap-8 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <FormField id="enamad" label="نماد اینماد (HTML)">
          {(props) => (
            <Textarea
              {...props}
              dir="ltr"
              className="font-mono text-xs"
              rows={8}
              value={enamadHtml}
              onChange={(e) => setEnamadHtml(e.target.value)}
            />
          )}
        </FormField>
        <FormField id="samandehi" label="نشان ساماندهی (اختیاری)">
          {(props) => (
            <Textarea
              {...props}
              dir="ltr"
              className="font-mono text-xs"
              rows={8}
              value={samandehiHtml}
              onChange={(e) => setSamandehiHtml(e.target.value)}
            />
          )}
        </FormField>
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="button" loading={pending} onClick={() => void save()}>
          ذخیره
        </Button>
      </div>
      <div className="rounded-lg border border-border bg-surface p-4">
        <h2 className="font-semibold">پیش‌نمایش</h2>
        {!previewEnamad.ok ? (
          <p className="mt-2 text-sm text-danger">{'error' in previewEnamad ? previewEnamad.error : ''}</p>
        ) : previewEnamad.html ? (
          <div
            className="mt-4 rounded bg-white p-2"
            dangerouslySetInnerHTML={{ __html: previewEnamad.html }}
          />
        ) : null}
        {!previewSamandehi.ok ? (
          <p className="mt-2 text-sm text-danger">{'error' in previewSamandehi ? previewSamandehi.error : ''}</p>
        ) : previewSamandehi.html ? (
          <div
            className="mt-4 rounded bg-white p-2"
            dangerouslySetInnerHTML={{ __html: previewSamandehi.html }}
          />
        ) : null}
      </div>
    </div>
  );
}