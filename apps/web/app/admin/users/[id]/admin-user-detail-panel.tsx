'use client';

import {
  USER_ACQUISITION_CHANNELS,
  SUPPORT_CONTACT_CHANNELS,
  acquisitionChannelLabelFa,
  formatJalali,
  formatRialAsToman,
  instagramAccountStatusLabelFa,
  paymentReceiptKindLabelFa,
  paymentReceiptStatusLabelFa,
  subscriptionStatusLabelFa,
  supportContactChannelLabelFa,
} from '@directora/core';
import { Badge, Button, EmptyState, Input, Select, SelectItem, Switch, Textarea, toast } from '@directora/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

type Detail = Awaited<ReturnType<typeof import('../../../../src/admin/service').getAdminUserDetail>>;

export function AdminUserDetailPanel({ initial }: { initial: NonNullable<Detail> }) {
  const router = useRouter();
  const [channel, setChannel] = useState(initial.user.acquisitionChannel ?? '');
  const [contactChannel, setContactChannel] = useState<string>('PHONE');
  const [contactSummary, setContactSummary] = useState('');
  const [daysDelta, setDaysDelta] = useState('');
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const workspaceId = initial.currentSubscription?.workspaceId ?? initial.workspaces[0]?.id ?? '';

  const instagramAccounts = initial.workspaces.flatMap((ws) => ws.instagramAccounts);
  const subscriptions = initial.workspaces.flatMap((ws) => ws.subscriptions);
  const receipts = initial.workspaces.flatMap((ws) => ws.receipts);

  async function saveChannel() {
    const response = await fetch(`/api/admin/users/${initial.user.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        acquisitionChannel: channel || null,
      }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      toast.error(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    toast.success('کانال جذب ذخیره شد');
    router.refresh();
  }

  async function addContact() {
    const response = await fetch(`/api/admin/users/${initial.user.id}/support-contacts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: contactChannel, summary: contactSummary }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      toast.error(body.error ?? 'ثبت تماس ممکن نشد');
      return;
    }
    toast.success('تماس ثبت شد');
    setContactSummary('');
    router.refresh();
  }

  async function adjustDays() {
    const delta = Number(daysDelta);
    if (!Number.isInteger(delta) || delta === 0) {
      toast.error('تعداد روز نامعتبر است');
      return;
    }
    if (!reason.trim()) {
      toast.error('دلیل لازم است');
      return;
    }
    if (!confirmed) {
      toast.error('گزینهٔ تأیید را علامت بزنید');
      return;
    }
    const csrf = await fetchCsrfToken();
    const response = await fetch(`/api/admin/users/${initial.user.id}/subscription-adjust`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(csrf ? { 'x-csrf-token': csrf } : {}),
      },
      body: JSON.stringify({ workspaceId, daysDelta: delta, reason: reason.trim(), confirmed: true }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string; endsAt?: string };
    if (!response.ok) {
      toast.error(body.error ?? 'تغییر اشتراک ممکن نشد');
      return;
    }
    toast.success('اشتراک به‌روز شد');
    setDaysDelta('');
    setReason('');
    setConfirmed(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="بازگشت">
        <Link href="/admin/users" className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-sm">
          بازگشت به فهرست
        </Link>
      </nav>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold">{initial.user.displayName ?? 'کاربر'}</h1>
        <Badge variant={initial.user.isActive ? 'success' : 'danger'}>
          {initial.user.isActive ? 'فعال' : 'معطل'}
        </Badge>
      </div>

      <section className="grid gap-3 rounded-xl border border-border p-4 md:grid-cols-2">
        <p>
          موبایل: <bdi dir="ltr">{initial.user.phoneE164 ?? '—'}</bdi>
        </p>
        <p>
          ایمیل: <bdi dir="ltr">{initial.user.email ?? '—'}</bdi>
        </p>
        <p>کانال جذب: {acquisitionChannelLabelFa(initial.user.acquisitionChannel)}</p>
        {initial.currentSubscription ? (
          <p>
            اشتراک: {initial.currentSubscription.planName} ({subscriptionStatusLabelFa(initial.currentSubscription.status)})
            — پایان{' '}
            <span className="tabular-nums">
              {formatJalali(new Date(initial.currentSubscription.endsAt), 'numeric')}
            </span>
          </p>
        ) : (
          <p className="text-muted">بدون اشتراک فعال</p>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-border p-4">
        <h2 className="text-lg font-semibold">کانال جذب</h2>
        <Select label="کانال" value={channel || 'NONE'} onValueChange={(v) => setChannel(v === 'NONE' ? '' : v)}>
          <SelectItem value="NONE">نامشخص</SelectItem>
          {USER_ACQUISITION_CHANNELS.map((value) => (
            <SelectItem key={value} value={value}>
              {acquisitionChannelLabelFa(value)}
            </SelectItem>
          ))}
        </Select>
        <Button type="button" onClick={() => void saveChannel()}>
          ذخیره کانال
        </Button>
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-border p-4">
        <h2 className="text-lg font-semibold">تغییر روز اشتراک</h2>
        <Input
          value={daysDelta}
          onChange={(e) => setDaysDelta(e.target.value.replace(/[^\d-]/g, ''))}
          dir="ltr"
          aria-label="تغییر روز"
          placeholder="مثلاً 7 یا -3"
        />
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          aria-label="دلیل تغییر اشتراک"
          placeholder="دلیل اجباری"
        />
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={confirmed} onCheckedChange={setConfirmed} aria-label="تأیید تغییر اشتراک" />
          تأیید می‌کنم این تغییر اشتراک درست است
        </label>
        <Button type="button" variant="outline" onClick={() => void adjustDays()}>
          اعمال تغییر روز
        </Button>
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-border p-4">
        <h2 className="text-lg font-semibold">تماس پشتیبانی</h2>
        <Select label="کانال تماس" value={contactChannel} onValueChange={setContactChannel}>
          {SUPPORT_CONTACT_CHANNELS.map((value) => (
            <SelectItem key={value} value={value}>
              {supportContactChannelLabelFa(value)}
            </SelectItem>
          ))}
        </Select>
        <Textarea
          value={contactSummary}
          onChange={(e) => setContactSummary(e.target.value)}
          aria-label="خلاصه تماس"
        />
        <Button type="button" onClick={() => void addContact()}>
          ثبت تماس
        </Button>
        {initial.supportContacts.length === 0 ? (
          <EmptyState
            kind="first-use"
            title="تماس پشتیبانی ثبت نشده"
            description="اولین تماس با این کاربر را از فرم بالا ثبت کنید."
          />
        ) : (
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {initial.supportContacts.map((row) => (
              <li key={row.id} className="rounded border border-border p-2">
                <span className="text-muted tabular-nums">{formatJalali(new Date(row.createdAt), 'numeric')}</span> ·{' '}
                {supportContactChannelLabelFa(row.channel)} · {row.actorName}: {row.summary}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">پیج‌های متصل</h2>
        {instagramAccounts.length === 0 ? (
          <EmptyState kind="first-use" title="پیج اینستاگرام متصل نیست" description="هنوز حسابی به فضای کار متصل نشده است." />
        ) : (
          <ul className="text-sm">
            {instagramAccounts.map((a) => (
              <li key={a.id}>
                <bdi dir="ltr">@{a.username}</bdi> ({instagramAccountStatusLabelFa(a.status)})
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">تاریخچهٔ اشتراک</h2>
        {subscriptions.length === 0 ? (
          <EmptyState kind="first-use" title="تاریخچهٔ اشتراکی نیست" description="برای این کاربر رکورد اشتراکی ثبت نشده است." />
        ) : (
          <ul className="text-sm">
            {subscriptions.map((s) => (
              <li key={s.id}>
                {s.planName} — {subscriptionStatusLabelFa(s.status)} —{' '}
                <span className="tabular-nums">{formatJalali(new Date(s.startsAt), 'numeric')}</span> →{' '}
                <span className="tabular-nums">{formatJalali(new Date(s.endsAt), 'numeric')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">پرداخت‌ها</h2>
        {receipts.length === 0 ? (
          <EmptyState kind="first-use" title="پرداختی ثبت نشده" description="فیش یا حمایتی برای این کاربر یافت نشد." />
        ) : (
          <ul className="text-sm">
            {receipts.map((r) => (
              <li key={r.id}>
                {paymentReceiptKindLabelFa(r.kind)}
                {r.kind !== 'SUPPORT' ? ` — ${r.planName}` : ''} — {formatRialAsToman(BigInt(r.amountRial))} —{' '}
                {paymentReceiptStatusLabelFa(r.status)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}