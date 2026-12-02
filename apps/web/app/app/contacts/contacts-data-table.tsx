'use client';

import { toPersianDigits } from '@directora/core';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  DialogContent,
  EmptyState,
  Input,
  Pagination,
  Select,
  SelectItem,
  Textarea,
  toast,
  type DataColumn,
} from '@directora/ui';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

type ContactRow = {
  id: string;
  displayName: string | null;
  instagramUsername: string | null;
  phoneE164: string | null;
  tags: string[];
  notes: string | null;
  source: string;
};

export function ContactsDataTable() {
  const params = useSearchParams();
  const initialQ = params.get('q') ?? '';
  const [query, setQuery] = useState(initialQ);
  const [search, setSearch] = useState(initialQ);
  const [tag, setTag] = useState('');
  const [hasPhone, setHasPhone] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [withPhone, setWithPhone] = useState(0);
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState({
    displayName: '',
    instagramUsername: '',
    phone: '',
    tags: '',
    notes: '',
  });
  const pageSize = 15;

  const load = useCallback(async () => {
    setStatus('loading');
    const urlParams = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      q: search,
    });
    if (tag) urlParams.set('tag', tag);
    if (hasPhone) urlParams.set('hasPhone', hasPhone);
    const response = await fetch(`/api/contacts?${urlParams}`);
    const body = (await response.json().catch(() => null)) as {
      contacts?: ContactRow[];
      total?: number;
      withPhone?: number;
    } | null;
    if (!response.ok || !body?.contacts) {
      setStatus('error');
      return;
    }
    setTotal(body.total ?? 0);
    setWithPhone(body.withPhone ?? 0);
    setRows(body.contacts);
    setStatus(body.contacts.length === 0 ? 'empty' : 'ready');
  }, [hasPhone, page, search, tag]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const columns = useMemo<DataColumn<ContactRow>[]>(
    () => [
      {
        accessorKey: 'displayName',
        header: 'نام',
        cell: ({ row }) => row.original.displayName || '—',
      },
      {
        id: 'instagram',
        header: 'اینستاگرام',
        cell: ({ row }) =>
          row.original.instagramUsername ? (
            <bdi dir="ltr">@{row.original.instagramUsername}</bdi>
          ) : (
            '—'
          ),
      },
      {
        id: 'phone',
        header: 'موبایل',
        cell: ({ row }) => (
          <bdi dir="ltr">{row.original.phoneE164 ? row.original.phoneE164 : '—'}</bdi>
        ),
      },
      {
        id: 'tags',
        header: 'تگ',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.tags.map((t) => (
              <Badge key={t} variant="neutral">
                {t}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: 'source',
        header: 'منبع',
        cell: ({ row }) => row.original.source,
      },
    ],
    [],
  );

  async function createContact() {
    const response = await fetch('/api/contacts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        displayName: draft.displayName || undefined,
        instagramUsername: draft.instagramUsername || undefined,
        phone: draft.phone || undefined,
        tags: draft.tags
          .split(/[,،|]/)
          .map((t) => t.trim())
          .filter(Boolean),
        notes: draft.notes || undefined,
      }),
    });
    if (!response.ok) {
      toast.error('ذخیره مخاطب ممکن نشد');
      return;
    }
    toast.success('مخاطب اضافه شد');
    setCreateOpen(false);
    setDraft({ displayName: '', instagramUsername: '', phone: '', tags: '', notes: '' });
    void load();
  }

  async function importCsv(file: File) {
    const csv = await file.text();
    const response = await fetch('/api/contacts/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ csv }),
    });
    const body = (await response.json().catch(() => ({}))) as { created?: number };
    if (!response.ok) {
      toast.error('ورود فایل ناموفق بود');
      return;
    }
    toast.success(`${toPersianDigits(String(body.created ?? 0))} مخاطب وارد شد`);
    void load();
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted">
          کل: {toPersianDigits(String(total))} — دارای موبایل: {toPersianDigits(String(withPhone))}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setCreateOpen(true)}>
            افزودن مخاطب
          </Button>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-border px-3 text-sm hover:bg-surface-sunken">
            ورود CSV/اکسل
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importCsv(file);
              }}
            />
          </label>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void (async () => {
                const response = await fetch('/api/contacts/export');
                if (!response.ok) {
                  toast.error('خروجی گرفتن ممکن نشد');
                  return;
                }
                const blob = await response.blob();
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement('a');
                anchor.href = url;
                anchor.download = 'contacts.csv';
                anchor.click();
                URL.revokeObjectURL(url);
              })();
            }}
          >
            خروجی CSV
          </Button>
          <Link href="/app/sms" className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm hover:bg-surface-sunken">
            پیامک به مخاطبین
          </Link>
        </div>
      </div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(query);
        }}
      >
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="جستجوی مخاطب"
          placeholder="جستجو نام، یوزرنیم، موبایل"
          className="min-w-[12rem] flex-1"
        />
        <Input value={tag} onChange={(e) => setTag(e.target.value)} aria-label="فیلتر تگ" placeholder="تگ" />
        <Select label="موبایل" value={hasPhone || 'all'} onValueChange={(v) => setHasPhone(v === 'all' ? '' : v)}>
          <SelectItem value="all">همه</SelectItem>
          <SelectItem value="1">دارای موبایل</SelectItem>
          <SelectItem value="0">بدون موبایل</SelectItem>
        </Select>
        <Button type="submit">اعمال فیلتر</Button>
      </form>

      {status === 'loading' ? (
        <p className="text-sm text-muted">در حال بارگذاری…</p>
      ) : status === 'error' ? (
        <EmptyState kind="filter" title="خطا" description="بارگذاری مخاطبین ممکن نشد." />
      ) : status === 'empty' ? (
        <EmptyState
          kind="first-use"
          title="هنوز مخاطبی ندارید"
          description="مخاطب را دستی اضافه کنید یا فایل CSV وارد کنید."
        />
      ) : (
        <>
          <DataTable caption="مخاطبین فضای کاری" columns={columns} data={rows} status="ready" />
          <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
        </>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent title="مخاطب جدید" description="فقط داده‌ای که خودتان وارد می‌کنید ذخیره می‌شود.">
          <Input
            placeholder="نام"
            value={draft.displayName}
            onChange={(e) => setDraft((d) => ({ ...d, displayName: e.target.value }))}
          />
          <Input
            placeholder="یوزرنیم اینستاگرام"
            value={draft.instagramUsername}
            onChange={(e) => setDraft((d) => ({ ...d, instagramUsername: e.target.value }))}
          />
          <Input
            placeholder="موبایل"
            value={draft.phone}
            onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
          />
          <Input
            placeholder="تگ‌ها (با کاما)"
            value={draft.tags}
            onChange={(e) => setDraft((d) => ({ ...d, tags: e.target.value }))}
          />
          <Textarea
            placeholder="یادداشت"
            value={draft.notes}
            onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
          />
          <Button type="button" onClick={() => void createContact()}>
            ذخیره
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
