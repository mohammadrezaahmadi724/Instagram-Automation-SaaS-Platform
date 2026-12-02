'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

const tabs = [
  { cat: 'all', label: 'همه' },
  { cat: 'auto', label: 'پاسخ خودکار' },
  { cat: 'form', label: 'فرم‌ساز' },
  { cat: 'showcase', label: 'ویترین‌ساز' },
  { cat: 'faq', label: 'سوالات متداول' },
  { cat: 'payment', label: 'دستور پرداخت' },
] as const;

export function AutomationTabs({ counts }: { counts: Record<string, number> }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const active = params.get('cat') ?? 'all';
  if (pathname !== '/app/automations') return null;

  return (
    <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist" aria-label="نوع دستور">
      {tabs.map((tab) => {
        const href = tab.cat === 'all' ? '/app/automations' : `/app/automations?cat=${tab.cat}`;
        const selected = active === tab.cat;
        const count = counts[tab.cat] ?? 0;
        return (
          <Link
            key={tab.cat}
            href={href}
            role="tab"
            aria-selected={selected}
            className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
              selected ? 'bg-primary text-primary-foreground' : 'bg-surface-sunken text-foreground'
            }`}
          >
            {tab.label}
            {tab.cat !== 'all' ? (
              <span className={`ms-1 tabular-nums ${selected ? 'text-primary-foreground/90' : 'text-subtle'}`}>
                ({count})
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}