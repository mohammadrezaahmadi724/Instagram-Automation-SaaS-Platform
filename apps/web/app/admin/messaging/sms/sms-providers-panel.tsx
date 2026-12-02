'use client';

import { Button, FormField, Input, Switch } from '@directora/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

type Provider = {
  id: string;
  adapter: string;
  label: string;
  isActive: boolean;
  priority: number;
  serviceLine: string | null;
  otpTemplate: string | null;
  lastTestAt: string | null;
  lastTestOk: boolean | null;
  verifiedAt: string | null;
  hasCredentials: boolean;
  implemented: boolean;
};

const kavenegarOtpHint =
  'دایرکتورا؛ کد ورود شما: %code%؛ اعتبار ۲ دقیقه؛ این کد را به کسی ندهید.';
const ippanelOtpHint = 'کد پترن تأییدشده در IPPanel (فیلد code پترن از نوع عدد). متن پترن در پنل فراز تنظیم می‌شود.';
const smsIrOtpHint =
  'شناسه عددی قالب Verify در پنل SMS.ir (بخش ارسال سریع). پارامتر پیش‌فرض نام Code است — در قالب پنل همین نام را بگذارید.';
const smsIrLineHint = 'برای پیامک متنی آزمایشی: شماره خط از پنل (مثلاً 30004505000017). OTP Verify به خط جدا نیاز ندارد.';

export function SmsProvidersPanel({
  initial,
  catalog,
}: {
  initial: Provider[];
  catalog: { id: string; label: string; implemented: boolean }[];
}) {
  const router = useRouter();
  const providers = initial;
  const [error, setError] = useState('');
  const [adapter, setAdapter] = useState('kavenegar');
  const [label, setLabel] = useState('کاوه‌نگار');
  const [apiKey, setApiKey] = useState('');
  const [serviceLine, setServiceLine] = useState('');
  const [otpTemplate, setOtpTemplate] = useState('');
  const [otpParamName, setOtpParamName] = useState('Code');
  const [testPhone, setTestPhone] = useState('');
  const [pending, setPending] = useState(false);

  async function createProvider() {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/sms/providers', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({
        adapter,
        label,
        isActive: true,
        serviceLine: serviceLine || null,
        otpTemplate: otpTemplate || null,
        credentials:
          adapter === 'kavenegar' || adapter === 'ippanel' || adapter === 'smsir'
            ? { apiKey }
            : { token: apiKey },
        settingsJson:
          adapter === 'ippanel' || adapter === 'smsir'
            ? { otpParamName: otpParamName.trim() || (adapter === 'ippanel' ? 'code' : 'Code') }
            : undefined,
      }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    setApiKey('');
    router.refresh();
  }

  async function toggleActive(item: Provider, active: boolean) {
    const csrf = await fetchCsrfToken();
    const response = await fetch(`/api/admin/sms/providers/${item.id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ label: item.label, isActive: active }),
    });
    if (!response.ok) return;
    router.refresh();
  }

  async function sendTest(id: string) {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch(`/api/admin/sms/providers/${id}/test`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ phone: testPhone, mode: 'otp' }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ارسال آزمایشی ناموفق بود');
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold">افزودن درگاه</h2>
        <p className="mt-1 text-sm text-muted">کلید API بعد از ذخیره فقط به‌صورت •••• نمایش داده می‌شود.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <FormField id="adapter" label="سرویس‌دهنده">
            {(field) => {
              const { id, invalid, 'aria-describedby': ariaDescribedBy } = field;
              return (
              <select
                id={id}
                aria-describedby={ariaDescribedBy}
                aria-invalid={invalid || undefined}
                className="w-full rounded-md border border-border bg-surface px-3 py-2"
                value={adapter}
                onChange={(e) => {
                  setAdapter(e.target.value);
                  const entry = catalog.find((row) => row.id === e.target.value);
                  if (entry) setLabel(entry.label);
                  setOtpParamName(e.target.value === 'ippanel' ? 'code' : 'Code');
                }}
              >
                {catalog.map((row) => (
                  <option key={row.id} value={row.id} disabled={!row.implemented}>
                    {row.label}
                    {row.implemented ? '' : ' (به‌زودی)'}
                  </option>
                ))}
              </select>
              );
            }}
          </FormField>
          <FormField id="label" label="نام نمایشی">
            {(field) => <Input {...field} value={label} onChange={(e) => setLabel(e.target.value)} />}
          </FormField>
          <FormField id="apiKey" label="کلید API / توکن">
            {(field) => (
              <Input {...field} type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
            )}
          </FormField>
          <FormField
            id="serviceLine"
            label={adapter === 'smsir' ? 'شماره خط (متن / تبلیغ)' : 'خط خدماتی (OTP)'}
            {...(adapter === 'smsir' ? { description: smsIrLineHint } : {})}
          >
            {(field) => <Input {...field} value={serviceLine} onChange={(e) => setServiceLine(e.target.value)} />}
          </FormField>
          {adapter === 'ippanel' || adapter === 'smsir' ? (
            <FormField
              id="otpParamName"
              label="نام پارامتر OTP در قالب"
              description={adapter === 'smsir' ? 'پیش‌فرض Code برای SMS.ir' : 'پیش‌فرض code برای IPPanel'}
            >
              {(field) => (
                <Input
                  {...field}
                  value={otpParamName}
                  onChange={(e) => setOtpParamName(e.target.value)}
                  dir="ltr"
                  autoComplete="off"
                />
              )}
            </FormField>
          ) : null}
          <FormField
            id="otpTemplate"
            label={
              adapter === 'ippanel'
                ? 'کد پترن OTP'
                : adapter === 'smsir'
                  ? 'شناسه قالب Verify'
                  : 'نام الگوی OTP'
            }
            description={
              adapter === 'ippanel'
                ? ippanelOtpHint
                : adapter === 'smsir'
                  ? smsIrOtpHint
                  : kavenegarOtpHint
            }
          >
            {(field) => <Input {...field} value={otpTemplate} onChange={(e) => setOtpTemplate(e.target.value)} />}
          </FormField>
        </div>
        {error ? (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="button" className="mt-4" loading={pending} onClick={() => void createProvider()}>
          ذخیره درگاه
        </Button>
      </div>

      <ProviderList providers={providers} onToggle={toggleActive} onTest={sendTest} testPhone={testPhone} setTestPhone={setTestPhone} pending={pending} />

      <Link href="/admin/messaging/sms/logs" className="text-link text-sm">
        مشاهدهٔ لاگ تحویل پیامک
      </Link>
    </div>
  );
}

function ProviderList({
  providers,
  onToggle,
  onTest,
  testPhone,
  setTestPhone,
  pending,
}: {
  providers: Provider[];
  onToggle: (item: Provider, active: boolean) => void;
  onTest: (id: string) => void;
  testPhone: string;
  setTestPhone: (value: string) => void;
  pending: boolean;
}) {
  if (providers.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted">
        هنوز درگاهی تنظیم نشده است. در dev/staging تا آن موقع `SMS_PROVIDER=console` استفاده می‌شود.
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <FormField id="test-phone" label="شماره برای ارسال آزمایشی">
        {(field) => <Input {...field} value={testPhone} onChange={(e) => setTestPhone(e.target.value)} />}
      </FormField>
      {providers.map((item) => (
        <div key={item.id} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold">{item.label}</p>
            <p className="text-sm text-muted">
              {item.adapter} · اولویت {item.priority}
              {item.verifiedAt ? ' · تأییدشده' : ' · تأییدنشده با سرویس واقعی'}
            </p>
            {item.lastTestAt ? (
              <p className="text-xs text-muted">
                آخرین تست: {item.lastTestOk ? 'موفق' : 'ناموفق'} ({new Date(item.lastTestAt).toLocaleString('fa-IR')})
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Switch checked={item.isActive} onCheckedChange={(checked) => void onToggle(item, checked)} aria-label="فعال" />
            <Button type="button" variant="secondary" loading={pending} onClick={() => void onTest(item.id)}>
              ارسال پیامک تست
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}