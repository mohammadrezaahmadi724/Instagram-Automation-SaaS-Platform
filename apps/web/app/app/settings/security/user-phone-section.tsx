'use client';

import { Button, FormField, Input } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { postWithCsrf } from '../../../../src/auth/client-auth';

export function UserPhoneSection({
  initial,
}: {
  initial: { verified: boolean; masked: string | null };
}) {
  const router = useRouter();
  const [masked, setMasked] = useState(initial.masked);
  const [verified, setVerified] = useState(initial.verified);
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  async function requestCode() {
    setBusy(true);
    setError('');
    setInfo('');
    const response = await postWithCsrf('/api/auth/phone/request', { body: { phone } });
    setBusy(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ارسال کد ممکن نشد');
      return;
    }
    setStep('code');
    setInfo('کد تأیید ارسال شد.');
  }

  async function confirmCode() {
    setBusy(true);
    setError('');
    const response = await postWithCsrf('/api/auth/phone/verify', { body: { phone, code } });
    setBusy(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string; masked?: string };
    if (!response.ok) {
      setError(body.error ?? 'تأیید ناموفق بود');
      return;
    }
    setVerified(true);
    setMasked(body.masked ?? masked);
    setOpen(false);
    setStep('phone');
    setPhone('');
    setCode('');
    setInfo('شماره موبایل تأیید شد.');
    router.refresh();
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6">
      <div>
        <h2 className="text-lg font-semibold">موبایل حساب</h2>
        <p className="mt-1 text-sm text-muted">برای اعلان‌های امنیتی و بازیابی حساب</p>
      </div>
      {verified && masked ? (
        <p className="text-sm">
          شماره تأییدشده: <span dir="ltr">{masked}</span>
        </p>
      ) : (
        <p className="text-sm text-muted">هنوز شماره موبایل تأییدشده‌ای ثبت نشده است.</p>
      )}
      {info ? <p className="text-sm text-muted">{info}</p> : null}
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {!open ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setOpen(true);
            setError('');
            setInfo('');
            setStep('phone');
          }}
        >
          {verified ? 'تغییر شماره' : 'افزودن و تأیید موبایل'}
        </Button>
      ) : (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          {step === 'phone' ? (
            <>
              <FormField id="account-phone" label="شماره موبایل" description="مثل 09128817343">
                {(field) => (
                  <Input {...field} value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
                )}
              </FormField>
              <PhoneFormActions busy={busy} onCancel={() => setOpen(false)} onPrimary={() => void requestCode()} primaryLabel="ارسال کد تأیید" />
            </>
          ) : (
            <>
              <FormField id="account-otp" label="کد ۶ رقمی">
                {(field) => (
                  <Input
                    {...field}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    dir="ltr"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                  />
                )}
              </FormField>
              <PhoneFormActions busy={busy} onCancel={() => setStep('phone')} onPrimary={() => void confirmCode()} primaryLabel="تأیید شماره" />
            </>
          )}
        </div>
      )}
    </section>
  );
}

function PhoneFormActions({
  busy,
  onCancel,
  onPrimary,
  primaryLabel,
}: {
  busy: boolean;
  onCancel: () => void;
  onPrimary: () => void;
  primaryLabel: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" onClick={onCancel}>
        انصراف
      </Button>
      <Button type="button" loading={busy} onClick={onPrimary}>
        {primaryLabel}
      </Button>
    </div>
  );
}