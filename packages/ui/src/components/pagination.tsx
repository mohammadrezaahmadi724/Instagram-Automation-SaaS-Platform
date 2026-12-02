'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { faDigits } from '../lib/digits';
import { cn } from '../lib/cn';

function compactPages(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const out: (number | 'gap')[] = [1];
  const windowStart = Math.max(2, current - 1);
  const windowEnd = Math.min(total - 1, current + 1);
  if (windowStart > 2) out.push('gap');
  for (let item = windowStart; item <= windowEnd; item += 1) out.push(item);
  if (windowEnd < total - 1) out.push('gap');
  out.push(total);
  return out;
}

const navBtn =
  'inline-flex min-h-9 items-center justify-center rounded-md px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';
const pageBtn =
  'inline-flex size-9 items-center justify-center rounded-md text-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function Pagination({
  page,
  pageCount,
  onPageChange,
  label = 'صفحه‌بندی',
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  label?: string;
}) {
  const items = compactPages(page, pageCount);
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-1">
      <button type="button" className={navBtn} aria-label="صفحه اول" disabled={page <= 1} onClick={() => onPageChange(1)}>
        اول
      </button>
      <button
        type="button"
        className={cn(navBtn, 'px-1')}
        aria-label="صفحه‌ی قبلی"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className="size-4 rtl:-scale-x-100" aria-hidden="true" />
      </button>
      {items.map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className="px-1 text-muted" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === page ? 'page' : undefined}
            className={cn(pageBtn, item === page ? 'bg-primary text-primary-foreground' : 'text-foreground')}
            onClick={() => onPageChange(item)}
          >
            {faDigits(item)}
          </button>
        ),
      )}
      <button
        type="button"
        className={cn(navBtn, 'px-1')}
        aria-label="صفحه‌ی بعدی"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
      </button>
      <button
        type="button"
        className={navBtn}
        aria-label="صفحه آخر"
        disabled={page >= pageCount}
        onClick={() => onPageChange(pageCount)}
      >
        آخر
      </button>
    </nav>
  );
}
