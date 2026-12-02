'use client';

import dynamic from 'next/dynamic';

const AdminDashboardCharts = dynamic(
  () => import('./admin-dashboard-charts').then((m) => m.AdminDashboardCharts),
  {
    ssr: false,
    loading: () => <p className="text-sm text-muted">در حال بارگذاری…</p>,
  },
);

export function AdminDashboardChartsLoader(
  props: React.ComponentProps<typeof AdminDashboardCharts>,
) {
  return <AdminDashboardCharts {...props} />;
}