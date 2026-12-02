'use client';

import { formatRialAsToman, formatJalali, toPersianDigits } from '@directora/core';
import { Badge, DataTable, EmptyState, type DataColumn } from '@directora/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';

type LedgerRow = {
  id: string;
  amountRial: string;
  direction: 'IN' | 'OUT';
  reason: string;
  createdAt: string;
};

type ReceiptRow = {
  id: string;
  planName: string;
  amountRial: string;
  referenceCode: string;
  createdAt: string;
};

export function WalletPanel() {
  const [balanceRial, setBalanceRial] = useState('0');
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [receipts, setReceipts] = useState<ReceiptRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    const response = await fetch('/api/wallet');
    const body = (await response.json().catch(() => null)) as {
      balanceRial?: string;
      ledger?: LedgerRow[];
      approvedReceipts?: ReceiptRow[];
    } | null;
    if (!response.ok || !body) {
      setStatus('error');
      return;
    }
    setBalanceRial(body.balanceRial ?? '0');
    setLedger(body.ledger ?? []);
    setReceipts(body.approvedReceipts ?? []);
    setStatus('ready');
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const ledgerColumns = useMemo<DataColumn<LedgerRow>[]>(
    () => [
      { accessorKey: 'reason', header: 'شرح' },
      {
        id: 'amount',
        header: 'مبلغ',
        cell: ({ row }) => formatRialAsToman(BigInt(row.original.amountRial)),
      },
      {
        id: 'dir',
        header: 'نوع',
        cell: ({ row }) => (
          <Badge variant={row.original.direction === 'IN' ? 'success' : 'neutral'}>
            {row.original.direction === 'IN' ? 'ورود' : 'خروج'}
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

  if (status === 'loading') return <p className="text-sm text-muted">در حال بارگذاری…</p>;
  if (status === 'error') {
    return <EmptyState kind="filter" title="خطا" description="بارگذاری کیف پول ممکن نشد." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <article className="rounded-xl border border-border bg-gradient-to-br from-primary/10 via-surface to-surface p-6 shadow-sm">
        <p className="text-sm text-muted">موجودی قابل استفاده</p>
        <p className="mt-1 text-3xl font-bold tabular-nums">{formatRialAsToman(BigInt(balanceRial))}</p>
        <p className="mt-2 text-sm text-muted">
          شارژ خودکار از درگاه آنلاین هنوز فعال نیست؛ پرداخت‌ها از مسیر کارت‌به‌کارت و تأیید فیش است.
        </p>
      </article>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">سوابق تأیید‌شده</h2>
        {receipts.length === 0 ? (
          <EmptyState kind="first-use" title="تراکنش تأیید‌شده‌ای نیست" description="پس از تأیید فیش توسط مدیر سیستم اینجا نمایش داده می‌شود." />
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {receipts.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <span>{row.planName}</span>
                <span className="tabular-nums">{formatRialAsToman(BigInt(row.amountRial))}</span>
                <span className="text-muted">{formatJalali(new Date(row.createdAt), 'numeric')}</span>
                <bdi dir="ltr" className="text-muted">
                  {row.referenceCode}
                </bdi>
              </li>
            ))}
          </ul>
        )}
      </section>
      {ledger.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">دفتر کیف ({toPersianDigits(String(ledger.length))})</h2>
          <DataTable caption="ledger کیف پول" columns={ledgerColumns} data={ledger} status="ready" />
        </section>
      ) : null}
    </div>
  );
}