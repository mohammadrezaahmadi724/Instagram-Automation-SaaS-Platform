import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, CardContent } from './card';
import { Skeleton } from './skeleton';
import { Sparkline } from './sparkline';
import { cn } from '../lib/cn';

const trendStyles = {
  up: { icon: ArrowUp, text: 'بیشتر', className: 'text-success' },
  down: { icon: ArrowDown, text: 'کمتر', className: 'text-danger' },
  flat: { icon: Minus, text: 'بدون تغییر', className: 'text-muted' },
} as const;

export type StatTrend = {
  direction: keyof typeof trendStyles;
  delta: string;
};

export function StatCard({
  label,
  value,
  icon,
  trend = null,
  sparkline,
  sparklineSummary,
  loading = false,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  trend?: StatTrend | null;
  sparkline?: number[] | undefined;
  sparklineSummary?: string | undefined;
  loading?: boolean;
}) {
  const item = trend ? trendStyles[trend.direction] : null;
  const TrendIcon = item?.icon;
  return (
    <Card data-testid="stat-card">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-subtle">{label}</p>
          {icon ? (
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[color:var(--cyan-500)] text-primary-foreground shadow-sm"
              aria-hidden="true"
            >
              {icon}
            </span>
          ) : null}
        </div>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <p className="text-3xl font-bold tabular-nums text-foreground">{value}</p>
        )}
        {sparkline && sparkline.length > 1 ? (
          <Sparkline values={sparkline} summary={sparklineSummary ?? label} />
        ) : null}
        {item && trend && TrendIcon ? (
          <p className={cn('inline-flex items-center gap-1 text-sm', item.className)}>
            <TrendIcon className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            <span>{item.text}</span>
            <span className="tabular-nums">{trend.delta}</span>
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}