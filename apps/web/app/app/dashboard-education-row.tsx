import { Icon } from '@directora/ui';
import Link from 'next/link';

const items = [
  { href: '/app/instagram', title: 'اتصال پیج', desc: 'OAuth رسمی متا', icon: 'instagram' as const },
  { href: '/app/automations/new?kind=auto', title: 'پاسخ خودکار', desc: 'ویزارد دو مرحله‌ای', icon: 'automations' as const },
  { href: '/app/contacts', title: 'مخاطبین', desc: 'تگ و CSV', icon: 'users' as const },
  { href: '/app/reports', title: 'گزارش تعامل', desc: 'بازهٔ زمانی', icon: 'chart' as const },
];

export function DashboardEducationRow() {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="edu-row-title">
      <h2 id="edu-row-title" className="text-lg font-semibold">
        مسیر سریع
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm transition hover:border-primary/40 hover:bg-surface-sunken"
          >
            <span className="rounded-lg bg-primary/10 p-2 text-primary">
              <Icon name={item.icon} size={20} />
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="font-medium text-foreground">{item.title}</span>
              <span className="text-xs text-muted">{item.desc}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}