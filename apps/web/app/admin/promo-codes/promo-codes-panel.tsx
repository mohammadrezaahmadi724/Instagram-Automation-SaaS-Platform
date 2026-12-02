'use client';

import { formatJalali, toPersianDigits } from '@directora/core';
import { Badge, Button, DataTable, EmptyState, Input, type DataColumn } from '@directora/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { postWithCsrf, putWithCsrf } from '../../../src/auth/client-auth';

type PromoRow = {
  id: string;
  code: string;
  percentOff: number;
  maxRedemptions: number | null;
  redemptionCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
};

export function PromoCodesPanel() {
  const [rows, setRows] = useState<PromoRow[]>([]);
  const [code, setCode] = useState('');
  const [percentOff, setPercentOff] = useState('10');
  const [maxRedemptions, setMaxRedemptions] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    const response = await fetch('/api/admin/promo-codes');
    const body = (await response.json().catch(() => null)) as { codes?: PromoRow[] } | null;
    if (!response.ok || !body?.codes) {
      setStatus('error');
      return;
    }
    setRows(body.codes);
    setStatus('ready');
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const columns = useMemo<DataColumn<PromoRow>[]>(
    () => [
      {
        id: 'code',
        header: 'کد',
        cell: ({ row }) => <bdi dir="ltr">{row.original.code}</bdi>,
      },
      {
        id: 'percent',
        header: 'تخفیف',
        cell: ({ row }) => `${toPersianDigits(String(row.original.percentOff))}٪`,
      },
      {
        id: 'usage',
        header: 'استفاده',
        cell: ({ row }) =>
          `${toPersianDigits(String(row.original.redemptionCount))}${
            row.original.maxRedemptions ? ` / ${toPersianDigits(String(row.original.maxRedemptions))}` : ''
          }`,
      },
      {
        id: 'expires',
        header: 'انقضا',
        cell: ({ row }) =>
          row.original.expiresAt ? formatJalali(new Date(row.original.expiresAt), 'numeric') : '—',
      },
      {
        id: 'state',
        header: 'وضعیت',
        cell: ({ row }) => (
          <Badge variant={row.original.isActive ? 'success' : 'neutral'}>
            {row.original.isActive ? 'فعال' : 'غیرفعال'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'عمل',
        cell: ({ row }) => (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void putWithCsrf(`/api/admin/promo-codes/${row.original.id}`, {
                isActive: !row.original.isActive,
              }).then(() => load());
            }}
          >
            {row.original.isActive ? 'غیرفعال' : 'فعال'}
          </Button>
        ),
      },
    ],
    [load],
  );

  async function create() {
    setError('');
    const response = await postWithCsrf('/api/admin/promo-codes', {
      body: {
        code,
        percentOff: Number(percentOff),
        ...(maxRedemptions ? { maxRedemptions: Number(maxRedemptions) } : {}),
      },
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ثبت ممکن نشد');
      return;
    }
    setCode('');
    void load();
  }

  if (status === 'loading') return <p className="text-sm text-muted">در حال بارگذاری…</p>;
  if (status === 'error') {
    return <EmptyState kind="filter" title="خطا" description="بارگذاری کدهای تخفیف ممکن نشد." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          کد
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="SUMMER20" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          درصد
          <Input value={percentOff} onChange={(e) => setPercentOff(e.target.value)} inputMode="numeric" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          سقف استفاده
          <Input
            value={maxRedemptions}
            onChange={(e) => setMaxRedemptions(e.target.value)}
            placeholder="اختیاری"
            inputMode="numeric"
          />
        </label>
        <Button type="submit">ایجاد کد</Button>
        {error ? <p className="w-full text-sm text-danger">{error}</p> : null}
      </form>
      <DataTable caption="کدهای تخفیف" columns={columns} data={rows} status={rows.length ? 'ready' : 'empty'} />
    </div>
  );
}