'use client';

import { formatRialAsToman, paymentReceiptKindLabelFa, paymentReceiptStatusLabelFa } from '@directora/core';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  DialogActions,
  DialogContent,
  EmptyState,
  FieldError,
  Input,
  Pagination,
  Select,
  SelectItem,
  Textarea,
  toast,
  type DataColumn,
} from '@directora/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { JalaliDateInput, jalaliToIsoParam } from '../../../src/components/jalali-date-input';

type Receipt = {
  id: string;
  kind: 'SUBSCRIPTION' | 'SUPPORT';
  workspaceName: string;
  planName: string;
  amountRial: string;
  referenceCode: string;
  payerCardLast4: string | null;
  note: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote: string | null;
  supporterDisplayName: string | null;
  supporterAnonymous: boolean;
  hasReceiptImage: boolean;
};

type StatusFilter = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';
type KindFilter = 'ALL' | 'SUBSCRIPTION' | 'SUPPORT';

export function AdminReceiptsDataTable() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('PENDING');
  const [kindFilter, setKindFilter] = useState<KindFilter>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<Receipt[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [rejecting, setRejecting] = useState<Receipt | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const pageSize = 20;

  const load = useCallback(async () => {
    setStatus('loading');
    const params = new URLSearchParams({
      page: String(page),
    });
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (kindFilter !== 'ALL') params.set('kind', kindFilter);
    if (fromDate) params.set('from', jalaliToIsoParam(fromDate) || fromDate);
    if (toDate) params.set('to', jalaliToIsoParam(toDate) || toDate);
    const response = await fetch(`/api/admin/receipts?${params.toString()}`);
    const body = (await response.json().catch(() => null)) as {
      receipts?: Receipt[];
      total?: number;
      error?: string;
    } | null;
    if (!response.ok || !body?.receipts) {
      setStatus('error');
      return;
    }
    const needle = search.trim().toLowerCase();
    const filtered = needle
      ? body.receipts.filter(
          (row) =>
            row.workspaceName.toLowerCase().includes(needle) ||
            row.referenceCode.toLowerCase().includes(needle) ||
            row.planName.toLowerCase().includes(needle),
        )
      : body.receipts;
    setTotal(body.total ?? 0);
    setRows(filtered);
    setStatus(filtered.length === 0 ? 'empty' : 'ready');
  }, [fromDate, kindFilter, page, search, statusFilter, toDate]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  const approve = useCallback(
    async (id: string) => {
      const response = await fetch(`/api/admin/receipts/${id}/approve`, { method: 'POST' });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        toast.error(body.error ?? 'تأیید ممکن نشد');
        return;
      }
      toast.success('فیش تأیید شد');
      void load();
    },
    [load],
  );

  async function reject() {
    if (!rejecting) return;
    const response = await fetch(`/api/admin/receipts/${rejecting.id}/reject`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reviewNote: reason }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'رد فیش ممکن نشد');
      toast.error(body.error ?? 'رد فیش ممکن نشد');
      return;
    }
    toast.success('فیش رد شد');
    setRejecting(null);
    setReason('');
    void load();
  }

  const columns = useMemo<DataColumn<Receipt>[]>(
    () => [
      {
        id: 'kind',
        header: 'نوع',
        cell: ({ row }) => paymentReceiptKindLabelFa(row.original.kind),
      },
      { accessorKey: 'workspaceName', header: 'فضا' },
      {
        id: 'planOrSupporter',
        header: 'پلن / حمایت‌کننده',
        cell: ({ row }) =>
          row.original.kind === 'SUPPORT'
            ? row.original.supporterAnonymous
              ? 'ناشناس'
              : row.original.supporterDisplayName || '—'
            : row.original.planName,
      },
      {
        id: 'amount',
        header: 'مبلغ',
        cell: ({ row }) => formatRialAsToman(BigInt(row.original.amountRial)),
      },
      {
        id: 'reference',
        header: 'پیگیری',
        cell: ({ row }) => (
          <bdi dir="ltr">
            {row.original.referenceCode}
            {row.original.payerCardLast4 ? ` · ${row.original.payerCardLast4}` : ''}
          </bdi>
        ),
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
            {paymentReceiptStatusLabelFa(row.original.status)}
          </Badge>
        ),
      },
      {
        id: 'receiptImage',
        header: 'رسید',
        cell: ({ row }) =>
          row.original.hasReceiptImage ? (
            <a
              className="text-link"
              href={`/api/admin/receipts/${row.original.id}/image`}
              target="_blank"
              rel="noreferrer"
            >
              تصویر
            </a>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        id: 'actions',
        header: 'عملیات',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'PENDING' ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => void approve(row.original.id)}>
                تأیید
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setRejecting(row.original)}
              >
                رد
              </Button>
            </div>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
    ],
    [approve],
  );

  const filterChips: { id: StatusFilter; label: string }[] = [
    { id: 'PENDING', label: 'در انتظار' },
    { id: 'APPROVED', label: 'تأییدشده' },
    { id: 'REJECTED', label: 'ردشده' },
    { id: 'ALL', label: 'همه' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <form
          className="flex min-w-0 flex-1 flex-col gap-2 sm:max-w-md"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(query);
          }}
        >
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جستجو در فضا، پلن یا پیگیری…"
            aria-label="جستجوی فیش"
          />
        </form>
        <div className="flex flex-wrap gap-2">
          {filterChips.map((chip) => (
            <Button
              key={chip.id}
              type="button"
              size="sm"
              variant={statusFilter === chip.id ? 'primary' : 'outline'}
              onClick={() => {
                setStatusFilter(chip.id);
                setPage(1);
              }}
            >
              {chip.label}
            </Button>
          ))}
        </div>
        <Select label="نوع فیش" value={kindFilter} onValueChange={(v) => { setKindFilter(v as KindFilter); setPage(1); }}>
          <SelectItem value="ALL">همه</SelectItem>
          <SelectItem value="SUBSCRIPTION">اشتراک</SelectItem>
          <SelectItem value="SUPPORT">حمایت</SelectItem>
        </Select>
        <JalaliDateInput
          label="از تاریخ"
          value={fromDate}
          onChange={(value) => {
            setFromDate(value);
            setPage(1);
          }}
          className="w-36"
        />
        <JalaliDateInput
          label="تا تاریخ"
          value={toDate}
          onChange={(value) => {
            setToDate(value);
            setPage(1);
          }}
          className="w-36"
        />
      </div>
      {status === 'empty' && rows.length === 0 && search === '' && statusFilter === 'PENDING' ? (
        <EmptyState
          kind="first-use"
          title="فیش در انتظاری نیست"
          description="فیش‌های تازه‌ثبت‌شده اینجا دیده می‌شوند."
        />
      ) : (
        <>
          <DataTable
            data={rows}
            columns={columns}
            caption="فیش‌های کارت‌به‌کارت"
            status={status}
            clientPagination={false}
          />
          <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
        </>
      )}
      <Dialog open={rejecting !== null} onOpenChange={(open) => !open && setRejecting(null)}>
        <DialogContent title="رد فیش" description="دلیل رد برای کاربر ذخیره می‌شود.">
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            aria-label="دلیل رد"
          />
          {error ? <FieldError id="reject-error">{error}</FieldError> : null}
          <DialogActions>
            <Button type="button" onClick={() => void reject()}>
              ثبت رد
            </Button>
          </DialogActions>
        </DialogContent>
      </Dialog>
    </div>
  );
}