'use client';

import { formatRialAsToman } from '@directora/core';
import { Button, FieldError, Input, Switch, Textarea, toast } from '@directora/ui';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type Props = {
  cardNumber: string;
  accountHolderName: string;
  suggestedAmountsRial: string[];
  customAmountEnabled: boolean;
  minAmountRial: string;
  maxAmountRial: string;
};

export function SupportContributionForm(props: Props) {
  const router = useRouter();
  const [amountRial, setAmountRial] = useState(props.suggestedAmountsRial[0] ?? '');
  const [customAmount, setCustomAmount] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [payerCardLast4, setPayerCardLast4] = useState('');
  const [paidAt, setPaidAt] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const usingCustom = props.customAmountEnabled && customAmount.trim().length > 0;
  const effectiveAmount = useMemo(
    () => (usingCustom ? customAmount.trim() : amountRial),
    [amountRial, customAmount, usingCustom],
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (!file) {
      setError('تصویر رسید را انتخاب کنید');
      return;
    }
    setPending(true);
    const body = new FormData();
    body.set('amountRial', effectiveAmount);
    body.set('referenceCode', referenceCode);
    body.set('payerCardLast4', payerCardLast4);
    body.set('paidAt', paidAt);
    body.set('displayName', displayName);
    body.set('anonymous', anonymous ? 'true' : 'false');
    if (note.trim()) body.set('note', note.trim());
    body.set('receiptImage', file);
    const response = await fetch('/api/support/contributions', { method: 'POST', body });
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    setPending(false);
    if (!response.ok) {
      const message = payload?.error ?? 'ثبت ممکن نشد';
      setError(message);
      toast.error(message);
      return;
    }
    router.push('/support-us/thanks');
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-sm text-subtle">واریز به کارت (کارت‌به‌کارت — بدون درگاه آنلاین)</p>
        <p className="mt-2 text-lg font-semibold">
          <bdi dir="ltr">{props.cardNumber || '—'}</bdi>
        </p>
        <p className="text-sm">{props.accountHolderName || '—'}</p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">مبلغ</legend>
        <div className="flex flex-wrap gap-2">
          {props.suggestedAmountsRial.map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={!usingCustom && amountRial === value ? 'primary' : 'outline'}
              onClick={() => {
                setAmountRial(value);
                setCustomAmount('');
              }}
            >
              {formatRialAsToman(BigInt(value))}
            </Button>
          ))}
        </div>
        {props.customAmountEnabled ? (
          <label className="flex flex-col gap-1 text-sm">
            مبلغ دلخواه (ریال)
            <Input
              value={customAmount}
              onChange={(event) => setCustomAmount(event.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              dir="ltr"
              aria-label="مبلغ دلخواه به ریال"
              placeholder={`بین ${props.minAmountRial} و ${props.maxAmountRial}`}
            />
          </label>
        ) : null}
      </fieldset>

      <label className="flex flex-col gap-1 text-sm">
        شماره پیگیری
        <Input
          value={referenceCode}
          onChange={(event) => setReferenceCode(event.target.value)}
          dir="ltr"
          aria-label="شماره پیگیری"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        چهار رقم آخر کارت مبدأ
        <Input
          value={payerCardLast4}
          onChange={(event) => setPayerCardLast4(event.target.value.replace(/\D/g, '').slice(0, 4))}
          inputMode="numeric"
          dir="ltr"
          aria-label="چهار رقم آخر کارت"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        تاریخ پرداخت
        <Input
          type="date"
          value={paidAt}
          onChange={(event) => setPaidAt(event.target.value)}
          aria-label="تاریخ پرداخت"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        تصویر رسید (حداکثر ۵ مگابایت، JPG/PNG/WebP)
        <Input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="تصویر رسید"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        نام نمایشی (اختیاری)
        <Input
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          disabled={anonymous}
          aria-label="نام نمایشی"
        />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm">
        ثبت به‌صورت ناشناس
        <Switch checked={anonymous} onCheckedChange={setAnonymous} aria-label="ثبت به‌صورت ناشناس" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        یادداشت (اختیاری)
        <Textarea value={note} onChange={(event) => setNote(event.target.value)} aria-label="یادداشت" />
      </label>
      {error ? <FieldError id="support-error">{error}</FieldError> : null}
      <Button type="submit" disabled={pending}>
        {pending ? 'در حال ارسال…' : 'ثبت پرداخت حمایت'}
      </Button>
    </form>
  );
}