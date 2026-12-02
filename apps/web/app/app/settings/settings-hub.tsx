import { Icon } from '@directora/ui';
import Link from 'next/link';

const links = [
  { href: '/app/settings/accounts', title: 'حساب‌های متصل', desc: 'پیج‌های اینستاگرام workspace', icon: 'instagram' as const },
  { href: '/app/settings/security', title: 'امنیت و دستگاه‌ها', desc: 'نشست‌ها و خروج از همه', icon: 'authMethods' as const },
  { href: '/app/notifications', title: 'اعلان‌ها', desc: 'مرکز اعلان درون‌برنامه', icon: 'notifications' as const },
];

export function SettingsHub() {
  return (
    <nav className="grid gap-3 sm:grid-cols-3" aria-label="بخش‌های تنظیمات">
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 shadow-sm hover:border-primary/30 hover:bg-surface-sunken"
        >
          <Icon name={item.icon} size={20} />
          <span className="font-medium">{item.title}</span>
          <span className="text-xs text-muted">{item.desc}</span>
        </Link>
      ))}
    </nav>
  );
}