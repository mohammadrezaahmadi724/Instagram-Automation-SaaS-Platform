'use client';

import dynamic from 'next/dynamic';

const AdminSalesCharts = dynamic(
  () => import('./admin-sales-charts').then((m) => m.AdminSalesCharts),
  {
    ssr: false,
    loading: () => <p className="text-sm text-muted">در حال بارگذاری نمودار فروش…</p>,
  },
);

export function AdminSalesChartsLoader(
  props: React.ComponentProps<typeof AdminSalesCharts>,
) {
  return <AdminSalesCharts {...props} />;
}