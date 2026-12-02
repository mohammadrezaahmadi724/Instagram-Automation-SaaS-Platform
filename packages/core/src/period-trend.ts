export type PeriodTrendDirection = 'up' | 'down' | 'flat';

export type PeriodTrend = {
  direction: PeriodTrendDirection;
  delta: string;
};

/** Returns null when there is no meaningful comparison (both zero). */
export function periodTrend(
  current: number,
  previous: number,
  formatDelta?: (value: number) => string,
): PeriodTrend | null {
  if (current === 0 && previous === 0) return null;
  const fmt = formatDelta ?? ((n) => String(Math.abs(n)));
  if (previous === 0) {
    return { direction: 'up', delta: fmt(current) };
  }
  const diff = current - previous;
  if (diff === 0) return { direction: 'flat', delta: '۰' };
  const pct = Math.round((diff / previous) * 100);
  return {
    direction: diff > 0 ? 'up' : 'down',
    delta: `${fmt(Math.abs(pct))}٪`,
  };
}