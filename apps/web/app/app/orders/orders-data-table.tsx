'use client';

import { formatRialAsToman, formatJalali, toPersianDigits } from '@directora/core';
import { Badge, Button, DataTable, EmptyState, type DataColumn } from '@directora/ui';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';

type OrderRow = {
  id: string;
  planName: string;
  amountRial: string;
  referenceCode: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  promoCode: string | null;
  prorateCreditRial: string;
  reviewNote: string | null;
};

const statusLabel = {
  PENDING: 'در انتظار',
  APPROVED: 'تأیید شده',
  REJECTED: 'رد شده',
} as const;

const tabs = [
  { id: 'ALL', label: 'همه' },
  { id: 'PENDING', label: 'در انتظار' },
  { id: 'APPROVED', label: 'تأیید شده' },
  { id: 'REJECTED', label: 'رد شده' },
] as const;

export function OrdersDataTable() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('ALL');
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    const params = tab === 'ALL' ? '' : `?status=${tab}`;
    const response = await fetch(`/api/orders${params}`);
    const body = (await response.json().catch(() => null)) as { orders?: OrderRow[] } | null;
    if (!response.ok || !body?.orders) {
      setStatus('error');
      return;
    }
    setRows(body.orders);
    setStatus(body.orders.length === 0 ? 'empty' : 'ready');
  }, [tab]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const columns = useMemo<DataColumn<OrderRow>[]>(
    () => [
      { accessorKey: 'planName', header: 'پلن' },
      {
        id: 'amount',
        header: 'مبلغ',
        cell: ({ row }) => formatRialAsToman(BigInt(row.original.amountRial)),
      },
      {
        id: 'reference',
        header: 'پیگیری',
        cell: ({ row }) => <bdi dir="ltr">{row.original.referenceCode}</bdi>,
      },
      {
        id: 'status',
        header: 'وضعیت',
        cell: ({ row }) => (
          <Badge
            variant={
              row.original.status === 'APPROVED'
                ? 'success'
                : row.original.status === 'REJECTED'
                  ? 'danger'
                  : 'warning'
            }
          >
            {statusLabel[row.original.status]}
          </Badge>
        ),
      },
      {
        id: 'date',
        header: 'تاریخ',
        cell: ({ row }) => formatJalali(new Date(row.original.createdAt), 'numeric'),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Button
            key={item.id}
            type="button"
            size="sm"
            variant={tab === item.id ? 'primary' : 'outline'}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
        <Link href="/app/billing" className="ms-auto text-sm text-link">
          خرید اشتراک
        </Link>
      </div>
      {status === 'loading' ? (
        <p className="text-sm text-muted">در حال بارگذاری…</p>
      ) : status === 'error' ? (
        <EmptyState kind="filter" title="خطا" description="بارگذاری سفارش‌ها ممکن نشد." />
      ) : status === 'empty' ? (
        <EmptyState
          kind="first-use"
          title="سفارشی نیست"
          description="پس از ثبت فیش کارت‌به‌کارت، سفارش اینجا دیده می‌شود."
          action={
            <Link href="/app/billing" className="text-link">
              رفتن به اشتراک
            </Link>
          }
        />
      ) : (
        <>
          <p className="text-sm text-muted">{toPersianDigits(String(rows.length))} سفارش</p>
          <DataTable caption="سفارش‌های فضای کاری" columns={columns} data={rows} status="ready" />
        </>
      )}
    </div>
  );
}