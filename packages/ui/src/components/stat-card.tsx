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

const iconTones = {
  brand: 'from-[#056FDF] to-[#09C7FF]',
  success: 'from-[#0c8a4f] to-[#2ec177]',
  warning: 'from-[#e85f05] to-[#ffad6b]',
  info: 'from-[#0170a4] to-[#09C7FF]',
} as const;

export function StatCard({
  label,
  value,
  icon,
  iconTone = 'brand',
  trend = null,
  sparkline,
  sparklineSummary,
  loading = false,
  className,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  iconTone?: keyof typeof iconTones;
  trend?: StatTrend | null;
  sparkline?: number[] | undefined;
  sparklineSummary?: string | undefined;
  loading?: boolean;
  className?: string;
}) {
  const item = trend ? trendStyles[trend.direction] : null;
  const TrendIcon = item?.icon;
  return (
    <Card data-testid="stat-card" className={cn('min-w-0 overflow-hidden', className)}>
      <CardContent className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <p className="min-w-0 text-sm font-medium text-subtle">{label}</p>
          {icon ? (
            <span
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-primary-foreground shadow-md',
                iconTones[iconTone],
              )}
              aria-hidden="true"
            >
              {icon}
            </span>
          ) : null}
        </div>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <p className="truncate text-3xl font-extrabold tracking-tight tabular-nums text-foreground md:text-4xl">
            {value}
          </p>
        )}
        {sparkline && sparkline.length > 1 ? (
          <div className="max-w-full overflow-hidden">
            <Sparkline values={sparkline} summary={sparklineSummary ?? label} className="max-w-full" />
          </div>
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