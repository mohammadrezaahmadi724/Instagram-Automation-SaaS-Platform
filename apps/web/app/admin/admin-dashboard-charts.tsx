'use client';

import { toPersianDigits } from '@directora/core';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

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
  return (
    <div className="h-48" role="img" aria-label="نمودار ثبت‌نام ۳۰ روز">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={signupDaily}>
          <XAxis dataKey="date" hide />
          <YAxis hide />
          <Tooltip formatter={(v: number) => toPersianDigits(String(v))} />
          <Area
            type="monotone"
            dataKey="count"
            stroke="var(--cyan-500)"
            fill="var(--cyan-200)"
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