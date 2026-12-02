'use client';

import { toPersianDigits } from '@directora/core';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Input,
  Pagination,
  toast,
  type DataColumn,
} from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

type UserRow = {
  id: string;
  phoneE164: string | null;
  email?: string | null;
  displayName: string | null;
  isActive: boolean;
  workspaces: { id: string; name: string }[];
};

export function AdminUsersDataTable() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<UserRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const pageSize = 15;

  const load = useCallback(async () => {
    setStatus('loading');
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      q: search,
      sort: 'createdAt',
      direction: 'desc',
    });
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
  }, [page, search]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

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
        id: 'actions',
        header: 'عملیات',
        enableSorting: false,
        cell: ({ row }) => (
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
        ),
      },
    ],
    [load, router],
  );

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(query.trim());
        }}
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="جستجوی کاربر"
          placeholder="نام، موبایل یا ایمیل"
          className="min-w-[12rem] flex-1"
        />
        <Button type="submit" variant="outline">
          جستجو
        </Button>
      </form>
      {status === 'empty' && rows.length === 0 ? (
        <EmptyState kind="filter" title="کاربری نیست" description="عبارت جستجو را عوض کنید." />
      ) : (
        <>
          <DataTable data={rows} columns={columns} status={status} onRetry={() => void load()} caption="کاربران" />
          {pageCount > 1 ? (
            <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
          ) : null}
        </>
      )}
    </div>
  );
}