'use client';

import { toPersianDigits } from '@directora/core';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export function AdminDashboardCharts({
  signupDaily,
}: {
  signupDaily: { date: string; count: number }[];
}) {
  const hasData = signupDaily.some((row) => row.count > 0);
  if (!hasData) {
    return (
      <p className="text-sm text-subtle">
        هنوز ثبت‌نام جدیدی در ۳۰ روز اخیر نیست؛ نمودار بعد از اولین کاربر پر می‌شود.
      </p>
    );
  }
  const showX = signupDaily.length <= 12;
  return (
    <div className="mt-2 h-56" role="img" aria-label="نمودار ثبت‌نام ۳۰ روز">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={signupDaily} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="adminSignupFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--cyan-500)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--cyan-500)" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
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
            formatter={(v: number) => [toPersianDigits(String(v)), 'ثبت‌نام']}
            labelFormatter={(label) => `تاریخ: ${toPersianDigits(String(label))}`}
            contentStyle={{ borderRadius: 8, direction: 'rtl', textAlign: 'right' }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="var(--cyan-500)"
            fill="url(#adminSignupFill)"
            strokeWidth={2}
            name="ثبت‌نام"
          />
        </AreaChart>
      </ResponsiveContainer>
      <table className="sr-only">
        <caption>ثبت‌نام روزانه</caption>
        <tbody>
          {signupDaily.map((row) => (
            <tr key={row.date}>
              <td>{row.date}</td>
              <td>{row.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}