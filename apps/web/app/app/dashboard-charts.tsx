'use client';

import { toPersianDigits } from '@directora/core';
import { EmptyState } from '@directora/ui';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const ruleColors = ['var(--primary)', 'var(--cyan-500)', 'var(--ink-500)'];

export function DashboardCharts({
  dailySuccess,
  rulesByStatus,
  usagePercent,
  monthSuccessCount,
  maxExecutions,
}: {
  dailySuccess: { date: string; count: number }[];
  rulesByStatus: { status: string; count: number }[];
  usagePercent: number | null;
  monthSuccessCount: number;
  maxExecutions: number | null;
}) {
  const hasDaily = dailySuccess.some((row) => row.count > 0);
  const statusLabels: Record<string, string> = {
    ACTIVE: 'فعال',
    PAUSED: 'متوقف',
    DRAFT: 'پیش‌نویس',
  };

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-lg font-semibold">دایرکت‌های موفق (۳۰ روز)</h2>
        {hasDaily ? (
          <>
            <div className="mt-4 h-56 min-w-0 max-w-full" role="img" aria-label="نمودار دایرکت موفق روزانه">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySuccess}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" hide />
                  <YAxis hide />
                  <Tooltip
                    formatter={(value: number) => toPersianDigits(String(value))}
                    labelFormatter={(label) => label}
                  />
                  <Bar dataKey="count" fill="var(--primary)" radius={4} name="موفق" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <table className="sr-only">
              <caption>دایرکت موفق روزانه</caption>
              <tbody>
                {dailySuccess.map((row) => (
                  <tr key={row.date}>
                    <td>{row.date}</td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <div className="mt-4">
            <EmptyState
              kind="logs"
              title="هنوز پاسخ موفقی ثبت نشده"
              description="با فعال‌کردن دستور و دریافت رویداد، روند ۳۰ روز اینجا نمایش داده می‌شود."
            />
          </div>
        )}
      </section>

      <section className="rounded-lg border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-lg font-semibold">دستورها بر اساس وضعیت</h2>
        {rulesByStatus.length > 0 ? (
          <>
            <div className="mt-4 h-56 min-w-0 max-w-full" role="img" aria-label="نمودار وضعیت دستورها">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={rulesByStatus} dataKey="count" nameKey="status" innerRadius={50}>
                    {rulesByStatus.map((entry, index) => (
                      <Cell key={entry.status} fill={ruleColors[index % ruleColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, _name, item) =>
                      `${statusLabels[String(item.payload.status)] ?? item.payload.status}: ${toPersianDigits(String(value))}`
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-2 text-sm text-subtle">
              {rulesByStatus.map((row) => (
                <li key={row.status}>
                  {statusLabels[row.status] ?? row.status}: {toPersianDigits(String(row.count))}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 text-sm text-subtle">هنوز دستوری ساخته نشده است.</p>
        )}
      </section>

      {maxExecutions ? (
        <section className="rounded-lg border border-border bg-surface p-4 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold">مصرف ماه جاری</h2>
          <p className="mt-1 text-sm text-subtle">
            {toPersianDigits(String(monthSuccessCount))} از{' '}
            {toPersianDigits(String(maxExecutions))} اجرای موفق
          </p>
          <div
            className="mt-3 h-3 overflow-hidden rounded-full bg-surface-sunken"
            role="progressbar"
            aria-label="مصرف ماه جاری نسبت به سقف پلن"
            aria-valuenow={usagePercent ?? 0}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full ${usagePercent && usagePercent >= 100 ? 'bg-danger' : usagePercent && usagePercent >= 80 ? 'bg-warning' : 'bg-primary'}`}
              style={{ width: `${usagePercent ?? 0}%` }}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}