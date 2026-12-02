'use client';

import { Badge, AppShell, type ShellNavItem } from '@directora/ui';
import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { userContactLabel } from '../../src/auth/phone';
import { BfcacheGuard } from '../../src/components/bfcache-guard';
import { ShellUserMenu } from '../../src/components/shell-user-menu';
import { SidebarLogoutButton } from '../../src/components/shell-logout';

const nav: ShellNavItem[] = [
  { href: '/admin', label: 'داشبورد', group: 'مدیریت', icon: <span aria-hidden="true">د</span> },
  {
    href: '/admin/receipts',
    label: 'فیش‌ها',
    group: 'مدیریت',
    icon: <span aria-hidden="true">ف</span>,
  },
  {
    href: '/admin/plans',
    label: 'پلن‌ها',
    group: 'مدیریت',
    icon: <span aria-hidden="true">پ</span>,
  },
  {
    href: '/admin/users',
    label: 'کاربران',
    group: 'مدیریت',
    icon: <span aria-hidden="true">ک</span>,
  },
  {
    href: '/admin/help',
    label: 'راهنما',
    group: 'مدیریت',
    icon: <span aria-hidden="true">ر</span>,
  },
  {
    href: '/admin/settings',
    label: 'تنظیمات',
    group: 'مدیریت',
    icon: <span aria-hidden="true">ظ</span>,
  },
  {
    href: '/admin/settings/auth',
    label: 'روش‌های ورود',
    group: 'مدیریت',
    icon: <span aria-hidden="true">و</span>,
  },
  {
    href: '/admin/settings/meta',
    label: 'اتصال Meta',
    group: 'مدیریت',
    icon: <span aria-hidden="true">م</span>,
  },
  {
    href: '/admin/messaging/sms',
    label: 'درگاه پیامک',
    group: 'مدیریت',
    icon: <span aria-hidden="true">پ</span>,
  },
  {
    href: '/admin/messaging/email',
    label: 'درگاه ایمیل',
    group: 'مدیریت',
    icon: <span aria-hidden="true">م</span>,
  },
  {
    href: '/admin/marketing/campaigns',
    label: 'بازاریابی',
    group: 'مدیریت',
    icon: <span aria-hidden="true">ب</span>,
  },
  {
    href: '/admin/marketing/consent',
    label: 'رضایت پیامکی/ایمیل',
    group: 'مدیریت',
    icon: <span aria-hidden="true">ر</span>,
  },
  {
    href: '/admin/audit',
    label: 'ثبت رویدادها',
    group: 'مدیریت',
    icon: <span aria-hidden="true">ث</span>,
  },
  {
    href: '/app',
    label: 'بازگشت به پنل',
    group: 'مدیریت',
    icon: <span aria-hidden="true">ب</span>,
  },
];

export function AdminShell({
  user,
  children,
}: {
  user: { displayName: string | null; phoneE164: string | null; email?: string | null };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const label = userContactLabel(user);

  return (
    <>
      <BfcacheGuard />
      <AppShell
        title="مدیریت دایرکتورا"
        nav={nav}
        currentPath={pathname}
        breadcrumb={[{ label: 'مدیریت' }]}
        sidebarFooter={
          <div className="flex flex-col gap-2">
            <SidebarLogoutButton />
            <Link href="/" className="text-center text-sm text-muted hover:text-foreground">
              بازگشت به سایت
            </Link>
          </div>
        }
        workspaceControl={
          <Badge variant="info" className="gap-1">
            <ShieldCheck className="size-4" aria-hidden="true" />
            مدیر سیستم
          </Badge>
        }
        userControl={<ShellUserMenu label={label} settingsHref="/app/settings" />}
      >
        {children}
      </AppShell>
    </>
  );
}