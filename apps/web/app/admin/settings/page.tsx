'use client';

import { Button, Input, Switch, Textarea, toast } from '@directora/ui';
import { useEffect, useState } from 'react';

type CardSetting = { cardNumber?: string; iban?: string; accountHolderName?: string };
type ContactSetting = { telegram?: string; whatsapp?: string; phone?: string; email?: string };
type SupportPaymentSetting = {
  enabled?: boolean;
  cardNumber?: string;
  accountHolderName?: string;
  suggestedAmountsRial?: string;
  customAmountEnabled?: boolean;
  minAmountRial?: string;
  maxAmountRial?: string;
  pageTitle?: string;
  pageIntro?: string;
};

export default function AdminSettingsPage() {
  const [card, setCard] = useState<CardSetting>({});
  const [contact, setContact] = useState<ContactSetting>({});
  const [support, setSupport] = useState<SupportPaymentSetting>({
    enabled: true,
    customAmountEnabled: true,
    suggestedAmountsRial: '500000,1000000,3000000',
  });

  useEffect(() => {
    void fetch('/api/admin/settings')
      .then((response) => response.json())
      .then((body: { settings: Record<string, unknown> }) => {
        setCard((body.settings['billing.card_to_card'] as CardSetting) ?? {});
        setContact((body.settings['support.contact'] as ContactSetting) ?? {});
        const rawSupport = body.settings['payment.support'];
        const row = (rawSupport && typeof rawSupport === 'object'
          ? (rawSupport as Record<string, unknown>)
          : {}) as Record<string, unknown>;
        const suggested = Array.isArray(row.suggestedAmountsRial)
          ? row.suggestedAmountsRial.filter((v): v is string => typeof v === 'string').join(',')
          : typeof row.suggestedAmountsRial === 'string'
            ? row.suggestedAmountsRial
            : '500000,1000000,3000000';
        setSupport({
          enabled: row.enabled !== false,
          cardNumber: typeof row.cardNumber === 'string' ? row.cardNumber : '',
          accountHolderName: typeof row.accountHolderName === 'string' ? row.accountHolderName : '',
          suggestedAmountsRial: suggested,
          customAmountEnabled: row.customAmountEnabled !== false,
          minAmountRial: typeof row.minAmountRial === 'string' ? row.minAmountRial : '100000',
          maxAmountRial: typeof row.maxAmountRial === 'string' ? row.maxAmountRial : '50000000',
          pageTitle: typeof row.pageTitle === 'string' ? row.pageTitle : '',
          pageIntro: typeof row.pageIntro === 'string' ? row.pageIntro : '',
        });
      });
  }, []);

  async function save() {
    const suggestedAmountsRial = (support.suggestedAmountsRial ?? '')
      .split(/[,،\s]+/)
      .map((v) => v.trim())
      .filter((v) => /^\d+$/.test(v));
    const response = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        'billing.card_to_card': card,
        'support.contact': contact,
        'payment.support': {
          enabled: support.enabled !== false,
          cardNumber: support.cardNumber ?? '',
          accountHolderName: support.accountHolderName ?? '',
          suggestedAmountsRial,
          customAmountEnabled: support.customAmountEnabled === true,
          minAmountRial: support.minAmountRial ?? '100000',
          maxAmountRial: support.maxAmountRial ?? '50000000',
          pageTitle: support.pageTitle ?? '',
          pageIntro: support.pageIntro ?? '',
        },
      }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      toast.error(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    toast.success('تنظیمات ذخیره شد');
  }

  return (
    <form
      className="mx-auto flex w-full max-w-xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <h1 className="text-3xl font-bold">تنظیمات پلتفرم</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">اشتراک — کارت‌به‌کارت</h2>
        <label className="flex flex-col gap-1 text-sm">
          شماره کارت
          <Input
            value={card.cardNumber ?? ''}
            onChange={(event) => setCard({ ...card, cardNumber: event.target.value })}
            dir="ltr"
            aria-label="شماره کارت اشتراک"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          شبا
          <Input
            value={card.iban ?? ''}
            onChange={(event) => setCard({ ...card, iban: event.target.value })}
            dir="ltr"
            aria-label="شبای اشتراک"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          نام صاحب حساب
          <Input
            value={card.accountHolderName ?? ''}
            onChange={(event) => setCard({ ...card, accountHolderName: event.target.value })}
            aria-label="نام صاحب حساب اشتراک"
          />
        </label>
      </section>

      <section className="flex flex-col gap-3 border-t border-border pt-4">
        <h2 className="text-xl font-semibold">حمایت از سازنده (`/support-us`)</h2>
        <label className="flex items-center justify-between gap-3 text-sm">
          صفحه فعال
          <Switch
            checked={support.enabled !== false}
            onCheckedChange={(checked) => setSupport({ ...support, enabled: checked })}
            aria-label="فعال بودن صفحه حمایت"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          شماره کارت حمایت
          <Input
            value={support.cardNumber ?? ''}
            onChange={(event) => setSupport({ ...support, cardNumber: event.target.value })}
            dir="ltr"
            aria-label="شماره کارت حمایت"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          نام صاحب کارت
          <Input
            value={support.accountHolderName ?? ''}
            onChange={(event) => setSupport({ ...support, accountHolderName: event.target.value })}
            aria-label="نام صاحب کارت حمایت"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          مبالغ پیشنهادی (ریال، با کاما)
          <Input
            value={support.suggestedAmountsRial ?? ''}
            onChange={(event) => setSupport({ ...support, suggestedAmountsRial: event.target.value })}
            dir="ltr"
            aria-label="مبالغ پیشنهادی حمایت"
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          مبلغ دلخواه
          <Switch
            checked={support.customAmountEnabled === true}
            onCheckedChange={(checked) => setSupport({ ...support, customAmountEnabled: checked })}
            aria-label="امکان مبلغ دلخواه"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          حداقل مبلغ دلخواه (ریال)
          <Input
            value={support.minAmountRial ?? ''}
            onChange={(event) => setSupport({ ...support, minAmountRial: event.target.value })}
            dir="ltr"
            aria-label="حداقل مبلغ حمایت"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          حداکثر مبلغ دلخواه (ریال)
          <Input
            value={support.maxAmountRial ?? ''}
            onChange={(event) => setSupport({ ...support, maxAmountRial: event.target.value })}
            dir="ltr"
            aria-label="حداکثر مبلغ حمایت"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          عنوان صفحه
          <Input
            value={support.pageTitle ?? ''}
            onChange={(event) => setSupport({ ...support, pageTitle: event.target.value })}
            aria-label="عنوان صفحه حمایت"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          متن معرفی
          <Textarea
            value={support.pageIntro ?? ''}
            onChange={(event) => setSupport({ ...support, pageIntro: event.target.value })}
            aria-label="متن معرفی صفحه حمایت"
          />
        </label>
      </section>

      <section className="flex flex-col gap-3 border-t border-border pt-4">
        <h2 className="text-xl font-semibold">تماس</h2>
        <label className="flex flex-col gap-1 text-sm">
          تلگرام
          <Input
            value={contact.telegram ?? ''}
            onChange={(event) => setContact({ ...contact, telegram: event.target.value })}
            dir="ltr"
            aria-label="تلگرام"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          واتساپ
          <Input
            value={contact.whatsapp ?? ''}
            onChange={(event) => setContact({ ...contact, whatsapp: event.target.value })}
            dir="ltr"
            aria-label="واتساپ"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          تلفن
          <Input
            value={contact.phone ?? ''}
            onChange={(event) => setContact({ ...contact, phone: event.target.value })}
            dir="ltr"
            aria-label="تلفن تماس"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          ایمیل
          <Input
            value={contact.email ?? ''}
            onChange={(event) => setContact({ ...contact, email: event.target.value })}
            dir="ltr"
            aria-label="ایمیل تماس"
          />
        </label>
      </section>

      <Button type="submit">ذخیره</Button>
    </form>
  );
}