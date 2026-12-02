'use client';

import { formatJalali, parseJalaliNumeric, toPersianDigits } from '@directora/core';
import { Button, Input, StatCard } from '@directora/ui';
import { useMemo, useState } from 'react';

type SeriesPoint = { day: string; success: number; failed: number; other: number };

function defaultJalaliRange() {
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  return {
    from: formatJalali(monthStart, 'numeric').replace(/\u200e/g, ''),
    to: formatJalali(today, 'numeric').replace(/\u200e/g, ''),
  };
}

export function ReportsPanel() {
  const defaults = useMemo(() => defaultJalaliRange(), []);
  const [fromJalali, setFromJalali] = useState(defaults.from);
  const [toJalali, setToJalali] = useState(defaults.to);
  const [totals, setTotals] = useState<{ success: number; failed: number; other: number; all: number } | null>(
    null,
  );
  const [series, setSeries] = useState<SeriesPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function runReport() {
    setLoading(true);
    setError('');
    const from = parseJalaliNumeric(fromJalali);
    const toStart = parseJalaliNumeric(toJalali);
    if (!from || !toStart) {
      setLoading(false);
      setError('تاریخ شمسی را به شکل ۱۴۰۴/۰۹/۰۱ وارد کنید');
      return;
    }
    const to = new Date(toStart);
    to.setHours(23, 59, 59, 999);
    if (to.getTime() < from.getTime()) {
      setLoading(false);
      setError('«تا» باید بعد از «از» باشد');
      return;
    }
    const response = await fetch(
      `/api/reports/interactions?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
    );
    const body = (await response.json().catch(() => null)) as {
      totals?: { success: number; failed: number; other: number; all: number };
      series?: SeriesPoint[];
      error?: string;
    } | null;
    setLoading(false);
    if (!response.ok || !body?.totals) {
      setError(body?.error ?? 'گزارش ممکن نشد');
      return;
    }
    setTotals(body.totals);
    setSeries(body.series ?? []);
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void runReport();
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          از (شمسی)
          <Input
            value={fromJalali}
            onChange={(e) => setFromJalali(e.target.value)}
            placeholder="1404/09/01"
            aria-label="از تاریخ شمسی"
            dir="ltr"
            className="text-end"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          تا (شمسی)
          <Input
            value={toJalali}
            onChange={(e) => setToJalali(e.target.value)}
            placeholder="1404/09/12"
            aria-label="تا تاریخ شمسی"
            dir="ltr"
            className="text-end"
          />
        </label>
        <Button type="submit" loading={loading}>
          محاسبهٔ گزارش
        </Button>
        <p className="w-full text-xs text-muted">فرمت: سال/ماه/روز؛ ارقام فارسی یا لاتین.</p>
      </form>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {totals ? (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="کل رویداد" value={toPersianDigits(String(totals.all))} />
            <StatCard label="موفق" value={toPersianDigits(String(totals.success))} />
            <StatCard label="ناموفق" value={toPersianDigits(String(totals.failed))} />
            <StatCard label="سایر" value={toPersianDigits(String(totals.other))} />
          </div>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface-sunken text-muted">
                <tr>
                  <th className="px-3 py-2 text-start">روز</th>
                  <th className="px-3 py-2 text-start">موفق</th>
                  <th className="px-3 py-2 text-start">ناموفق</th>
                  <th className="px-3 py-2 text-start">سایر</th>
                </tr>
              </thead>
              <tbody>
                {series.map((row) => (
                  <tr key={row.day} className="border-t border-border">
                    <td className="px-3 py-2 tabular-nums">{formatJalali(new Date(row.day), 'numeric')}</td>
                    <td className="px-3 py-2">{toPersianDigits(String(row.success))}</td>
                    <td className="px-3 py-2">{toPersianDigits(String(row.failed))}</td>
                    <td className="px-3 py-2">{toPersianDigits(String(row.other))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}