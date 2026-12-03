'use client';

import { toPersianDigits } from '@directora/core';
import { EmptyState } from '@directora/ui';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const ruleColors: Record<string, string> = {
  ACTIVE: 'var(--primary)',
  PAUSED: 'var(--cyan-500)',
  DRAFT: 'var(--ink-500)',
};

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
  const showX = dailySuccess.length <= 12;
  const statusLabels: Record<string, string> = {
    ACTIVE: 'فعال',
    PAUSED: 'متوقف',
    DRAFT: 'پیش‌نویس',
  };
  const pieData = rulesByStatus.map((row) => ({
    ...row,
    label: statusLabels[row.status] ?? row.status,
  }));

  const usageClass =
    usagePercent && usagePercent >= 100
      ? 'dashboard-usage-bar-danger'
      : usagePercent && usagePercent >= 80
        ? 'dashboard-usage-bar-warn'
        : 'dashboard-usage-bar';

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-2">
      <section className="dashboard-chart-panel p-4 shadow-sm">
        <h2 className="text-lg font-semibold">دایرکت‌های موفق (۳۰ روز)</h2>
        {hasDaily ? (
          <>
            <div className="mt-4 h-60 min-w-0 max-w-full" role="img" aria-label="نمودار دایرکت موفق روزانه">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySuccess} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="appBarFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--cyan-500)" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.85} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                  {showX ? (
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: 'var(--text-secondary)' }}
                      interval="preserveStartEnd"
                      tickFormatter={(v) => toPersianDigits(String(v).slice(5))}
                    />
                  ) : (
                    <XAxis dataKey="date" hide />
                  )}
                  <YAxis hide />
                  <Tooltip
                    formatter={(value: number) => [toPersianDigits(String(value)), 'موفق']}
                    labelFormatter={(label) => `تاریخ: ${toPersianDigits(String(label))}`}
                    contentStyle={{ borderRadius: 8, direction: 'rtl', textAlign: 'right' }}
                  />
                  <Bar dataKey="count" fill="url(#appBarFill)" radius={[6, 6, 0, 0]} name="موفق" />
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

      <section className="dashboard-chart-panel p-4 shadow-sm">
        <h2 className="text-lg font-semibold">دستورها بر اساس وضعیت</h2>
        {rulesByStatus.length > 0 ? (
          <>
            <div className="mt-4 h-64 min-w-0 max-w-full" role="img" aria-label="نمودار وضعیت دستورها">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.status} fill={ruleColors[entry.status] ?? 'var(--ink-400)'} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, _name, item) =>
                      `${String(item.payload.label)}: ${toPersianDigits(String(value))}`
                    }
                    contentStyle={{ borderRadius: 8, direction: 'rtl', textAlign: 'right' }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    formatter={(value) => (
                      <span className="text-sm text-foreground">{toPersianDigits(String(value))}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-3 flex flex-wrap gap-3 text-sm text-subtle">
              {pieData.map((row) => (
                <li key={row.status} className="inline-flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: ruleColors[row.status] ?? 'var(--ink-400)' }}
                    aria-hidden
                  />
                  {row.label}: {toPersianDigits(String(row.count))}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 text-sm text-subtle">هنوز دستوری ساخته نشده است.</p>
        )}
      </section>

      {maxExecutions ? (
        <section className="dashboard-chart-panel p-4 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold">مصرف ماه جاری</h2>
          <p className="mt-1 text-sm text-subtle">
            {toPersianDigits(String(monthSuccessCount))} از{' '}
            {toPersianDigits(String(maxExecutions))} اجرای موفق
          </p>
          <div
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-sunken"
            role="progressbar"
            aria-label="مصرف ماه جاری نسبت به سقف پلن"
            aria-valuenow={usagePercent ?? 0}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className={`h-full transition-[width] ${usageClass}`} style={{ width: `${usagePercent ?? 0}%` }} />
          </div>
        </section>
      ) : null}
    </div>
  );
}