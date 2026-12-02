'use client';

import dynamic from 'next/dynamic';

const DashboardCharts = dynamic(
  () => import('./dashboard-charts').then((module) => module.DashboardCharts),
  {
    ssr: false,
    loading: () => <p className="text-sm text-muted">در حال بارگذاری نمودارها…</p>,
  },
);

export function DashboardChartsLoader(
  props: React.ComponentProps<typeof DashboardCharts>,
) {
  return <DashboardCharts {...props} />;
}