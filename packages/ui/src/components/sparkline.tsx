type SparklineProps = {
  values: number[];
  /** Accessible short summary, e.g. "روند ۷ روز اخیر" */
  summary: string;
  className?: string;
};

export function Sparkline({ values, summary, className }: SparklineProps) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const width = 96;
  const height = 28;
  const step = width / (values.length - 1);
  const points = values
    .map((value, index) => {
      const x = index * step;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className ?? 'max-w-full'}
      style={{ maxWidth: '100%', height: 'auto' }}
      role="img"
      aria-label={summary}
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-primary"
        points={points}
      />
    </svg>
  );
}