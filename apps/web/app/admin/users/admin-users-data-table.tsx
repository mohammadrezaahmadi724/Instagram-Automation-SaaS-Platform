'use client';

import {
  acquisitionChannelLabelFa,
  formatJalali,
  subscriptionStatusLabelFa,
  toPersianDigits,
} from '@directora/core';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  DialogContent,
  EmptyState,
  Input,
  Label,
  Pagination,
  Select,
  SelectItem,
  Textarea,
  toast,
  type DataColumn,
} from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchCsrfToken } from '../../../src/auth/client-auth';
import { JalaliDateInput, jalaliToIsoParam } from '../../../src/components/jalali-date-input';

type SubscriptionFilter = 'ALL' | 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'NONE';

type UserRow = {
  id: string;
  phoneE164: string | null;
  email?: string | null;
  displayName: string | null;
  adminInternalNote: string | null;
  acquisitionChannelLabel?: string;
  instagramAccountCount?: number;
  isActive: boolean;
  workspaces: {
    id: string;
    name: string;
    subscription: { status: string; planName: string; endsAt: string } | null;
  }[];
};

export function AdminUsersDataTable() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [subFilter, setSubFilter] = useState<SubscriptionFilter>('ALL');
  const [channel, setChannel] = useState('');
  const [endsFrom, setEndsFrom] = useState('');
  const [endsTo, setEndsTo] = useState('');
  const [igMin, setIgMin] = useState('');
  const [planId, setPlanId] = useState('');
  const [plans, setPlans] = useState<{ id: string; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<UserRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteUser, setNoteUser] = useState<UserRow | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletUser, setWalletUser] = useState<UserRow | null>(null);
  const [walletWorkspaceId, setWalletWorkspaceId] = useState('');
  const [walletToman, setWalletToman] = useState('');
  const [walletReason, setWalletReason] = useState('شارژ دستی توسط مدیر سیستم');
  const pageSize = 15;

  const load = useCallback(async () => {
    setStatus('loading');
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      q: search,
      sort: 'createdAt',
      direction: 'desc',
      sub: subFilter,
    });
    if (channel) params.set('channel', channel);
    if (endsFrom) params.set('endsFrom', jalaliToIsoParam(endsFrom) || endsFrom);
    if (endsTo) params.set('endsTo', jalaliToIsoParam(endsTo) || endsTo);
    if (igMin) params.set('igMin', igMin);
    if (planId) params.set('planId', planId);
    const response = await fetch(`/api/admin/users?${params.toString()}`);
    const body = (await response.json().catch(() => null)) as {
      users?: UserRow[];
      total?: number;
      error?: string;
    } | null;
    if (!response.ok || !body?.users) {
      setStatus('error');
      return;
    }
    setTotal(body.total ?? 0);
    setRows(body.users);
    setStatus(body.users.length === 0 ? 'empty' : 'ready');
  }, [channel, endsFrom, endsTo, igMin, page, planId, search, subFilter]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  useEffect(() => {
    void fetch('/api/admin/plans')
      .then((res) => res.json())
      .then((body: { plans?: { id: string; name: string }[] }) => {
        setPlans(body.plans ?? []);
      })
      .catch(() => {
        setPlans([]);
      });
  }, []);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  async function saveNote() {
    if (!noteUser) return;
    const response = await fetch(`/api/admin/users/${noteUser.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ adminInternalNote: noteDraft.trim() || null }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      toast.error(payload.error ?? 'ذخیره یادداشت ممکن نشد');
      return;
    }
    toast.success('یادداشت ذخیره شد');
    setNoteOpen(false);
    void load();
  }

  async function submitWalletCredit() {
    if (!walletUser || !walletWorkspaceId) return;
    const toman = walletToman.replace(/[^\d]/g, '');
    if (!toman || BigInt(toman) <= 0n) {
      toast.error('مبلغ (تومان) نامعتبر است');
      return;
    }
    const amountRial = BigInt(toman) * 10n;
    const csrf = await fetchCsrfToken();
    if (!csrf) {
      toast.error('توکن امنیتی در دسترس نیست');
      return;
    }
    const response = await fetch('/api/admin/wallet/credit', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({
        workspaceId: walletWorkspaceId,
        amountRial: amountRial.toString(),
        reason: walletReason.trim(),
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string; balanceRial?: string };
    if (!response.ok) {
      toast.error(payload.error ?? 'شارژ کیف ممکن نشد');
      return;
    }
    toast.success('کیف پول شارژ شد');
    setWalletOpen(false);
  }

  const columns = useMemo<DataColumn<UserRow>[]>(
    () => [
      {
        accessorKey: 'displayName',
        header: 'نام',
        cell: ({ row }) => row.original.displayName || '—',
      },
      {
        id: 'contact',
        header: 'تماس',
        cell: ({ row }) => (
          <bdi dir="ltr" className="text-muted">
            {row.original.phoneE164 ?? row.original.email ?? '—'}
          </bdi>
        ),
      },
      {
        id: 'subscription',
        header: 'اشتراک',
        cell: ({ row }) => {
          const sub = row.original.workspaces[0]?.subscription;
          if (!sub) return <span className="text-muted">—</span>;
          return (
            <div className="flex flex-col gap-0.5">
              <Badge variant="neutral">{sub.planName}</Badge>
              <span className="text-xs text-muted">{subscriptionStatusLabelFa(sub.status)}</span>
            </div>
          );
        },
      },
      {
        id: 'endsAt',
        header: 'پایان اشتراک',
        cell: ({ row }) => {
          const endsAt = row.original.workspaces[0]?.subscription?.endsAt;
          if (!endsAt) return <span className="text-muted">—</span>;
          return <span className="tabular-nums">{formatJalali(new Date(endsAt), 'numeric')}</span>;
        },
      },
      {
        id: 'acquisition',
        header: 'جذب',
        cell: ({ row }) => row.original.acquisitionChannelLabel ?? '—',
      },
      {
        id: 'pages',
        header: 'پیج',
        cell: ({ row }) => toPersianDigits(String(row.original.instagramAccountCount ?? 0)),
      },
      {
        id: 'workspaces',
        header: 'فضاها',
        cell: ({ row }) => toPersianDigits(String(row.original.workspaces.length)),
      },
      {
        id: 'status',
        header: 'وضعیت',
        cell: ({ row }) => (
          <Badge variant={row.original.isActive ? 'success' : 'danger'}>
            {row.original.isActive ? 'فعال' : 'معطل'}
          </Badge>
        ),
      },
      {
        id: 'note',
        header: 'یادداشت CRM',
        cell: ({ row }) => (
          <Button
            type="button"
            size="sm"
            variant={row.original.adminInternalNote ? 'primary' : 'outline'}
            onClick={() => {
              setNoteUser(row.original);
              setNoteDraft(row.original.adminInternalNote ?? '');
              setNoteOpen(true);
            }}
          >
            {row.original.adminInternalNote ? 'ویرایش' : 'افزودن'}
          </Button>
        ),
      },
      {
        id: 'actions',
        header: 'عملیات',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => router.push(`/admin/users/${row.original.id}`)}>
            جزئیات
          </Button>
          {row.original.workspaces.length > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setWalletUser(row.original);
                setWalletWorkspaceId(row.original.workspaces[0]?.id ?? '');
                setWalletToman('');
                setWalletReason('شارژ دستی توسط مدیر سیستم');
                setWalletOpen(true);
              }}
            >
              شارژ کیف
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void fetch(`/api/admin/users/${row.original.id}`, {
                method: 'PATCH',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ isActive: !row.original.isActive }),
              }).then(async (res) => {
                const payload = (await res.json().catch(() => ({}))) as { error?: string };
                if (!res.ok) {
                  toast.error(payload.error ?? 'تغییر وضعیت ممکن نشد');
                  return;
                }
                toast.success(row.original.isActive ? 'کاربر غیرفعال شد' : 'کاربر فعال شد');
                router.refresh();
                void load();
              });
            }}
          >
            {row.original.isActive ? 'تعلیق' : 'فعال‌سازی'}
          </Button>
          </div>
        ),
      },
    ],
    [load, router],
  );

  const acquisitionOptions = (
    ['INSTAGRAM', 'TELEGRAM', 'OFFICE_PHONE', 'WEBSITE', 'OTHER'] as const
  ).map((value) => ({ value, label: acquisitionChannelLabelFa(value) }));

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-xl font-bold">کاربران و فضاها</h1>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(query.trim());
        }}
      >
        <div className="flex min-w-[12rem] flex-1 flex-col gap-1">
          <Label htmlFor="admin-users-search">جستجو</Label>
          <Input
            id="admin-users-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="جستجوی کاربر"
            placeholder="نام، موبایل یا ایمیل"
          />
        </div>
        <div className="flex min-w-[9rem] flex-col gap-1">
          <Label htmlFor="admin-users-sub-filter">وضعیت اشتراک</Label>
          <Select
            label="وضعیت اشتراک"
            value={subFilter}
            onValueChange={(value) => {
              setSubFilter(value as SubscriptionFilter);
              setPage(1);
            }}
          >
            <SelectItem value="ALL">همه</SelectItem>
            <SelectItem value="TRIAL">آزمایشی</SelectItem>
            <SelectItem value="ACTIVE">فعال</SelectItem>
            <SelectItem value="EXPIRED">منقضی</SelectItem>
            <SelectItem value="NONE">بدون اشتراک زنده</SelectItem>
          </Select>
        </div>
        <div className="flex min-w-[9rem] flex-col gap-1">
          <Label htmlFor="admin-users-plan-filter">پلن</Label>
          <Select
            label="پلن"
            value={planId || 'ALL'}
            onValueChange={(v) => {
              setPlanId(v === 'ALL' ? '' : v);
              setPage(1);
            }}
          >
            <SelectItem value="ALL">همه پلن‌ها</SelectItem>
            {plans.map((plan) => (
              <SelectItem key={plan.id} value={plan.id}>
                {plan.name}
              </SelectItem>
            ))}
          </Select>
        </div>
        <div className="flex min-w-[9rem] flex-col gap-1">
          <Label htmlFor="admin-users-channel-filter">کانال جذب</Label>
          <Select label="کانال جذب" value={channel || 'ALL'} onValueChange={(v) => setChannel(v === 'ALL' ? '' : v)}>
          <SelectItem value="ALL">همه</SelectItem>
            {acquisitionOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </Select>
        </div>
        <JalaliDateInput
          label="تاریخ پایان از"
          value={endsFrom}
          onChange={setEndsFrom}
          className="w-36"
        />
        <JalaliDateInput
          label="تاریخ پایان تا"
          value={endsTo}
          onChange={setEndsTo}
          className="w-36"
        />
        <div className="flex w-28 flex-col gap-1">
          <Label htmlFor="admin-users-ig-min">حداقل پیج</Label>
          <Input
            id="admin-users-ig-min"
            value={igMin}
            onChange={(e) => setIgMin(e.target.value.replace(/\D/g, ''))}
            aria-label="حداقل تعداد پیج"
            placeholder="۰"
            dir="ltr"
          />
        </div>
        <Button type="submit" variant="outline">
          جستجو
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const params = new URLSearchParams();
            if (search) params.set('q', search);
            if (subFilter !== 'ALL') params.set('sub', subFilter);
            if (channel) params.set('channel', channel);
            if (endsFrom) params.set('endsFrom', endsFrom);
            if (endsTo) params.set('endsTo', endsTo);
            if (igMin) params.set('igMin', igMin);
            if (planId) params.set('planId', planId);
            const url = `/api/admin/users/export?${params.toString()}`;
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.rel = 'noopener';
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
          }}
        >
          خروجی CSV
        </Button>
      </form>
      {status === 'empty' && rows.length === 0 ? (
        <EmptyState kind="filter" title="کاربری نیست" description="عبارت جستجو را عوض کنید." />
      ) : (
        <>
          <DataTable
            data={rows}
            columns={columns}
            status={status}
            onRetry={() => void load()}
            caption="کاربران"
            clientPagination={false}
          />
          {pageCount > 1 ? (
            <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
          ) : null}
        </>
      )}

      <Dialog open={walletOpen} onOpenChange={setWalletOpen}>
        <DialogContent
          title="شارژ کیف پول"
          description={
            walletUser
              ? `فضای پیش‌فرض: ${walletUser.workspaces.find((w) => w.id === walletWorkspaceId)?.name ?? '—'} (درگاه آنلاین تا ADR-007 غیرفعال است)`
              : 'درگاه آنلاین تا ADR-007 غیرفعال است.'
          }
        >
          {walletUser && walletUser.workspaces.length > 1 ? (
            <Select
              label="فضای کاری"
              value={walletWorkspaceId}
              onValueChange={setWalletWorkspaceId}
            >
              {walletUser.workspaces.map((ws) => (
                <SelectItem key={ws.id} value={ws.id}>
                  {ws.name}
                </SelectItem>
              ))}
            </Select>
          ) : null}
          <Input
            value={walletToman}
            onChange={(e) => setWalletToman(e.target.value)}
            inputMode="numeric"
            aria-label="مبلغ به تومان"
            placeholder="مبلغ (تومان)"
          />
          <Textarea
            value={walletReason}
            onChange={(e) => setWalletReason(e.target.value)}
            maxLength={200}
            rows={2}
            aria-label="شرح"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setWalletOpen(false)}>
              انصراف
            </Button>
            <Button type="button" onClick={() => void submitWalletCredit()}>
              تأیید شارژ
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent title="یادداشت داخلی CRM" description="فقط برای مدیر پلتفرم؛ کاربر آن را نمی‌بیند.">
          <Textarea
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            maxLength={2000}
            rows={5}
            aria-label="یادداشت داخلی"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setNoteOpen(false)}>
              انصراف
            </Button>
            <Button type="button" onClick={() => void saveNote()}>
              ذخیره
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}