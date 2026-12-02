'use client';

import { Button, FormField, Input } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

type Campaign = {
  id: string;
  name: string;
  status: string;
  channel: string;
  purpose: string;
  testSentAt: string | null;
  segment: { name: string };
};

export function MarketingCampaignsPanel({ campaigns, segments }: { campaigns: Campaign[]; segments: { id: string; name: string }[] }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [segmentId, setSegmentId] = useState(segments[0]?.id ?? '');
  const [channel, setChannel] = useState<'EMAIL' | 'SMS'>('EMAIL');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [testDestination, setTestDestination] = useState('');
  const [error, setError] = useState('');

  async function createCampaign() {
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/marketing/campaigns', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({
        name,
        channel,
        purpose: 'MARKETING',
        segmentId,
        emailSubject: channel === 'EMAIL' ? subject : undefined,
        emailBodyHtml: channel === 'EMAIL' ? `<p>${body}</p>` : undefined,
        emailBodyText: channel === 'EMAIL' ? body : undefined,
        smsBody: channel === 'SMS' ? body : undefined,
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string; id?: string };
    if (!response.ok) {
      setError(payload.error ?? 'ذخیره ممکن نشد');
      return;
    }
    router.refresh();
  }

  async function testSend(id: string) {
    const csrf = await fetchCsrfToken();
    await fetch(`/api/admin/marketing/campaigns/${id}/test`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ destination: testDestination }),
    });
    router.refresh();
  }

  async function schedule(id: string) {
    const csrf = await fetchCsrfToken();
    await fetch(`/api/admin/marketing/campaigns/${id}/schedule`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ scheduledAt: new Date().toISOString() }),
    });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <section className="rounded-xl border border-border p-4">
        <h2 className="font-semibold">کمپین جدید (MARKETING)</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <FormField id="c-name" label="نام">
            {(field) => <Input {...field} value={name} onChange={(e) => setName(e.target.value)} />}
          </FormField>
          <FormField id="c-seg" label="سگمنت">
            {(field) => {
              const { id, invalid, 'aria-describedby': ariaDescribedBy } = field;
              return (
                <select
                  id={id}
                  aria-describedby={ariaDescribedBy}
                  aria-invalid={invalid || undefined}
                  className="input w-full"
                  value={segmentId}
                  onChange={(e) => setSegmentId(e.target.value)}
                >
                  {segments.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      {seg.name}
                    </option>
                  ))}
                </select>
              );
            }}
          </FormField>
          <FormField id="c-channel" label="کانال">
            {(field) => {
              const { id, invalid, 'aria-describedby': ariaDescribedBy } = field;
              return (
                <select
                  id={id}
                  aria-describedby={ariaDescribedBy}
                  aria-invalid={invalid || undefined}
                  className="input w-full"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as 'EMAIL' | 'SMS')}
                >
                  <option value="EMAIL">ایمیل</option>
                  <option value="SMS">پیامک</option>
                </select>
              );
            }}
          </FormField>
          {channel === 'EMAIL' ? (
            <FormField id="c-subject" label="موضوع">
              {(field) => <Input {...field} value={subject} onChange={(e) => setSubject(e.target.value)} />}
            </FormField>
          ) : null}
          <FormField id="c-body" label={channel === 'SMS' ? 'متن (باید دایرکتورا و لغو11 داشته باشد)' : 'متن'}>
            {(field) => <Input {...field} value={body} onChange={(e) => setBody(e.target.value)} />}
          </FormField>
        </div>
        <Button className="mt-4" onClick={() => void createCampaign()}>
          ایجاد پیش‌نویس
        </Button>
      </section>
      <FormField id="test-dest" label="مقصد تست">
        {(field) => (
          <Input {...field} dir="ltr" value={testDestination} onChange={(e) => setTestDestination(e.target.value)} />
        )}
      </FormField>
      <ul className="flex flex-col gap-3">
        {campaigns.map((item) => (
          <li key={item.id} className="rounded-lg border border-border p-3 text-sm">
            <p className="font-medium">
              {item.name} — {item.status} ({item.channel}/{item.purpose})
            </p>
            <p className="text-muted">سگمنت: {item.segment.name}</p>
            <div className="mt-2 flex gap-2">
              <Button variant="secondary" onClick={() => void testSend(item.id)}>
                ارسال آزمایشی
              </Button>
              <Button onClick={() => void schedule(item.id)} disabled={!item.testSentAt}>
                زمان‌بندی فوری
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}