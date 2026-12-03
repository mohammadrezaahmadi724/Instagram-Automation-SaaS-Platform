'use client';

import { formatRialAsToman, toPersianDigits } from '@directora/core';
import { EmptyState } from '@directora/ui';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminSalesByPlanRow, AdminSalesDailyRow } from '../../src/admin/sales-analytics';

function formatDailyTooltip(value: number, name: string) {
  if (name === 'amountToman') {
    return [toPersianDigits(formatRialAsToman(BigInt(value) * 10n)), 'مبلغ (تومان)'];
  }
  return [toPersianDigits(String(value)), 'تعداد'];
}

export function AdminSalesCharts({
  salesDaily,
  salesByPlan,
}: {
  salesDaily: AdminSalesDailyRow[];
  salesByPlan: AdminSalesByPlanRow[];
}) {
  const chartDaily = salesDaily.map((row) => ({
    label: row.label,
    count: row.count,
    amountToman: Number(BigInt(row.amountRial) / 10n),
  }));
  const hasDaily = chartDaily.some((row) => row.count > 0 || row.amountToman > 0);
  const hasPlan = salesByPlan.some((row) => row.count > 0);

  const planChart = salesByPlan.map((row) => ({
    name: row.planName,
    count: row.count,
    amountToman: Number(BigInt(row.amountRial) / 10n),
  }));

  return (
    <div className="mt-2 flex flex-col gap-6">
      <div>
        <h3 className="mb-2 text-base font-semibold">فروش روزانه (۳۰ روز — تاریخ شمسی)</h3>
        {hasDaily ? (
          <div className="h-56" role="img" aria-label="نمودار فروش روزانه">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartDaily}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                <YAxis yAxisId="count" hide />
                <YAxis yAxisId="amount" orientation="left" hide />
                <Tooltip formatter={formatDailyTooltip as never} labelFormatter={(l) => toPersianDigits(String(l))} />
                <Area
                  yAxisId="count"
                  type="monotone"
                  dataKey="count"
                  stroke="var(--cyan-600)"
                  fill="var(--cyan-200)"
                  name="count"
                />
                <Area
                  yAxisId="amount"
                  type="monotone"
                  dataKey="amountToman"
                  stroke="var(--blue-600)"
                  fill="var(--blue-200)"
                  name="amountToman"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState
            kind="filter"
            title="فروشی در ۳۰ روز اخیر نیست"
            description="بعد از تأیید اولین فیش اشتراک، نمودار مبلغ و تعداد اینجا پر می‌شود."
          />
        )}
      </div>
      <div>
        <h3 className="mb-2 text-base font-semibold">فروش به تفکیک پلن</h3>
        {hasPlan ? (
          <div className="h-56" role="img" aria-label="فروش به تفکیک پلن">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planChart} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v: number, name: string) =>
                    name === 'amountToman'
                      ? [toPersianDigits(formatRialAsToman(BigInt(v) * 10n)), 'مبلغ']
                      : [toPersianDigits(String(v)), 'تعداد']
                  }
                />
                <Bar dataKey="count" fill="var(--cyan-500)" name="count" radius={4} />
              </BarChart>
            </ResponsiveContainer>
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="border-b text-start text-muted">
                  <th className="py-2 font-medium">پلن</th>
                  <th className="py-2 font-medium">تعداد</th>
                  <th className="py-2 font-medium">مبلغ</th>
                </tr>
              </thead>
              <tbody>
                {salesByPlan.map((row) => (
                  <tr key={row.planId} className="border-b border-border/60">
                    <td className="py-2">{row.planName}</td>
                    <td className="py-2">{toPersianDigits(String(row.count))}</td>
                    <td className="py-2">{formatRialAsToman(BigInt(row.amountRial))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            kind="filter"
            title="فروش تأییدشده‌ای ثبت نشده"
            description="جدول و نمودار پلن بعد از تأیید فیش‌های اشتراک نمایش داده می‌شود."
          />
        )}
      </div>
    </div>
  );
}