'use client';

import { useCallback, useState } from 'react';
import { Badge, Button, Card, Input, Switch, Textarea } from '@directora/ui';

type Catalog = {
  events: Array<{
    key: string;
    audience: string;
    category: string;
    wired: boolean;
    unwiredLabel?: string;
    sampleText: string;
    sampleTextSmsIr: string;
    vars: Array<{ name: string; maxLen: number }>;
    smsEnabled: boolean;
    smsAlwaysOn?: boolean;
  }>;
  providers: Array<{ id: string; label: string; adapter: string }>;
  servicePaused: boolean;
  lowBalanceThreshold: number | null;
};

export function SmsTemplatesPanel({ initial }: { initial: Catalog }) {
  const [catalog, setCatalog] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch('/api/admin/sms/templates');
    if (!response.ok) return;
    setCatalog((await response.json()) as Catalog);
  }, []);

  async function toggleEvent(eventKey: string, smsEnabled: boolean) {
    setMessage(null);
    const response = await fetch('/api/admin/sms/templates', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'toggle', eventKey, smsEnabled }),
    });
    const json = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setMessage(json?.error ?? 'ذخیره ناموفق بود');
      return;
    }
    await refresh();
  }

  async function saveSettings() {
    const response = await fetch('/api/admin/sms/templates', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'settings',
        servicePaused: catalog.servicePaused,
        lowBalanceThreshold: catalog.lowBalanceThreshold,
      }),
    });
    if (response.ok) setMessage('تنظیمات ذخیره شد');
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-4">
        <h2 className="text-lg font-semibold">تنظیمات کلی پیامک خدماتی</h2>
        <p className="text-sm text-muted">توقف خدماتی OTP را متوقف نمی‌کند.</p>
        <div className="mt-4 flex flex-col gap-3">
          <label className="flex items-center justify-between gap-4">
            <span>توقف پیامک خدماتی (به‌جز OTP)</span>
            <Switch
              checked={catalog.servicePaused}
              onCheckedChange={(checked) => setCatalog((c) => ({ ...c, servicePaused: checked }))}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>آستانه اعتبار کم (ریال)</span>
            <Input
              type="number"
              value={catalog.lowBalanceThreshold ?? ''}
              onChange={(e) =>
                setCatalog((c) => ({
                  ...c,
                  lowBalanceThreshold: e.target.value ? Number(e.target.value) : null,
                }))
              }
            />
          </label>
          <Button type="button" onClick={() => void saveSettings()}>
            ذخیره تنظیمات
          </Button>
        </div>
      </Card>

      {message ? <p className="text-sm text-muted">{message}</p> : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-sm">
          <thead>
            <tr className="border-b border-border text-start">
              <th className="p-2">رویداد</th>
              <th className="p-2">گیرنده</th>
              <th className="p-2">متن نمونه</th>
              <th className="p-2">وضعیت</th>
              <th className="p-2">پیامک</th>
            </tr>
          </thead>
          <tbody>
            {catalog.events.map((event) => (
              <tr key={event.key} className="border-b border-border align-top">
                <td className="p-2 font-mono text-xs">
                  <bdi>{event.key}</bdi>
                </td>
                <td className="p-2">{event.audience}</td>
                <td className="p-2">
                  <Textarea readOnly value={event.sampleText} rows={3} className="font-mono text-xs" />
                  <p className="mt-1 text-xs text-muted">SMS.ir: {event.sampleTextSmsIr}</p>
                </td>
                <td className="p-2">
                  {event.wired ? (
                    <Badge variant="success">متصل</Badge>
                  ) : (
                    <Badge variant="warning">{event.unwiredLabel ?? 'غیرمتصل'}</Badge>
                  )}
                </td>
                <td className="p-2">
                  <Switch
                    checked={event.smsEnabled}
                    disabled={Boolean(event.smsAlwaysOn)}
                    onCheckedChange={(checked) => void toggleEvent(event.key, checked)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">
        نگاشت قالب هر درگاه از API{' '}
        <span className="font-mono">/api/admin/sms/templates</span> قابل ویرایش است. دورهٔ شمارش سهمیه: اول ماه
        میلادی UTC (نه شمسی).
      </p>
    </div>
  );
}