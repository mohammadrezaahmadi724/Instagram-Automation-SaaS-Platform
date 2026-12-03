'use client';

import { toPersianDigits, type SiteBusinessInfo } from '@directora/core';
import { Button, FormField, Input, Textarea } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

export function BusinessSettingsPanel({ initial }: { initial: SiteBusinessInfo }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    setError('');
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/settings/business', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify(form),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    router.refresh();
  }

  const field = (key: keyof SiteBusinessInfo, label: string, opts?: { ltr?: boolean }) => (
    <FormField id={key} label={label} key={key}>
      {(props) => (
        <Input
          {...props}
          dir={opts?.ltr ? 'ltr' : undefined}
          value={form[key] ?? ''}
          onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
        />
      )}
    </FormField>
  );

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      {field('tradeName', 'نام تجاری')}
      {field('legalName', 'نام حقوقی / صاحب امتیاز')}
      <FormField id="postalAddress" label="آدرس پستی کامل">
        {(props) => (
          <Textarea
            {...props}
            value={form.postalAddress ?? ''}
            onChange={(e) => setForm((prev) => ({ ...prev, postalAddress: e.target.value }))}
          />
        )}
      </FormField>
      {field('postalCode', 'کد پستی (۱۰ رقم)')}
      {field('landline', 'تلفن ثابت', { ltr: true })}
      {field('supportMobile', 'موبایل پشتیبانی', { ltr: true })}
      {field('email', 'ایمیل', { ltr: true })}
      {field('supportHours', 'ساعات پاسخگویی')}
      {field('instagramUrl', 'لینک اینستاگرام', { ltr: true })}
      {field('telegramUrl', 'لینک تلگرام', { ltr: true })}
      <p className="text-xs text-muted">نمایش عمومی: اعداد با {toPersianDigits('0123456789')} فارسی می‌شوند.</p>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="button" loading={pending} onClick={() => void save()}>
        ذخیره
      </Button>
    </div>
  );
}