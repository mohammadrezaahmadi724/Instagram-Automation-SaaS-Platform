'use client';

import { Badge, AppShell, Icon, type ShellNavItem } from '@directora/ui';
import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { userContactLabel } from '../../src/auth/phone';
import { BfcacheGuard } from '../../src/components/bfcache-guard';
import { ShellUserMenu } from '../../src/components/shell-user-menu';
import { SidebarLogoutButton } from '../../src/components/shell-logout';
import { ShellBrand } from '../../src/components/shell-brand';

const nav: ShellNavItem[] = [
  { href: '/admin', label: 'داشبورد', group: 'نمای کلی', icon: <Icon name="dashboard" size={20} /> },
  { href: '/admin/users', label: 'کاربران', group: 'کاربران', icon: <Icon name="users" size={20} /> },
  { href: '/admin/plans', label: 'پلن‌ها', group: 'پلن‌ها', icon: <Icon name="plans" size={20} /> },
  {
    href: '/admin/promo-codes',
    label: 'کدهای تخفیف',
    group: 'پلن‌ها',
    icon: <Icon name="billing" size={20} />,
  },
  { href: '/admin/receipts', label: 'فیش‌ها', group: 'پرداخت‌ها', icon: <Icon name="receipts" size={20} /> },
  {
    href: '/admin/messaging/sms',
    label: 'درگاه پیامک',
    group: 'پیامک / ایمیل',
    icon: <Icon name="sms" size={20} />,
  },
  {
    href: '/admin/messaging/sms/logs',
    label: 'لاگ پیامک',
    group: 'پیامک / ایمیل',
    icon: <Icon name="logs" size={20} />,
  },
  {
    href: '/admin/messaging/email',
    label: 'درگاه ایمیل',
    group: 'پیامک / ایمیل',
    icon: <Icon name="email" size={20} />,
  },
  {
    href: '/admin/messaging/email/logs',
    label: 'لاگ ایمیل',
    group: 'پیامک / ایمیل',
    icon: <Icon name="logs" size={20} />,
  },
  {
    href: '/admin/marketing/campaigns',
    label: 'کمپین‌ها',
    group: 'بازاریابی',
    icon: <Icon name="marketing" size={20} />,
  },
  {
    href: '/admin/marketing/consent',
    label: 'رضایت و لغو',
    group: 'بازاریابی',
    icon: <Icon name="consent" size={20} />,
  },
  {
    href: '/admin/site/home',
    label: 'صفحه اصلی سایت',
    group: 'بازاریابی',
    icon: <Icon name="marketing" size={20} />,
  },
  {
    href: '/admin/site/header',
    label: 'هدر و منو',
    group: 'بازاریابی',
    icon: <Icon name="bars" size={20} />,
  },
  {
    href: '/admin/site/footer',
    label: 'فوتر سایت',
    group: 'بازاریابی',
    icon: <Icon name="bars" size={20} />,
  },
  {
    href: '/admin/site/about',
    label: 'درباره ما',
    group: 'بازاریابی',
    icon: <Icon name="marketing" size={20} />,
  },
  {
    href: '/admin/site/terms',
    label: 'شرایط استفاده',
    group: 'بازاریابی',
    icon: <Icon name="marketing" size={20} />,
  },
  {
    href: '/admin/site/privacy',
    label: 'حریم خصوصی',
    group: 'بازاریابی',
    icon: <Icon name="marketing" size={20} />,
  },
  {
    href: '/admin/site/refund-policy',
    label: 'بازگشت وجه',
    group: 'بازاریابی',
    icon: <Icon name="marketing" size={20} />,
  },
  {
    href: '/admin/site/blog',
    label: 'وبلاگ',
    group: 'بازاریابی',
    icon: <Icon name="marketing" size={20} />,
  },
  {
    href: '/admin/site/features',
    label: 'لندینگ قابلیت‌ها',
    group: 'بازاریابی',
    icon: <Icon name="marketing" size={20} />,
  },
  {
    href: '/admin/settings/auth',
    label: 'روش‌های ورود',
    group: 'تنظیمات',
    icon: <Icon name="authMethods" size={20} />,
  },
  {
    href: '/admin/integrations/meta',
    label: 'اتصال Meta',
    group: 'یکپارچه‌سازی‌ها',
    icon: <Icon name="meta" size={20} />,
  },
  {
    href: '/admin/integrations/meta',
    label: 'راهنمای Meta',
    group: 'یکپارچه‌سازی‌ها',
    icon: <Icon name="help" size={20} />,
  },
  {
    href: '/admin/settings',
    label: 'تنظیمات سایت',
    group: 'تنظیمات',
    icon: <Icon name="settings" size={20} />,
  },
  {
    href: '/admin/settings/business',
    label: 'اطلاعات کسب‌وکار',
    group: 'تنظیمات',
    icon: <Icon name="settings" size={20} />,
  },
  {
    href: '/admin/settings/trust-badges',
    label: 'نماد اعتماد',
    group: 'تنظیمات',
    icon: <Icon name="settings" size={20} />,
  },
  {
    href: '/admin/crm/contact-messages',
    label: 'پیام‌های تماس',
    group: 'کاربران',
    icon: <Icon name="email" size={20} />,
  },
  { href: '/admin/help', label: 'راهنما', group: 'تنظیمات', icon: <Icon name="help" size={20} /> },
  { href: '/admin/audit', label: 'ثبت رویدادها', group: 'تنظیمات', icon: <Icon name="audit" size={20} /> },
  {
    href: '/app',
    label: 'بازگشت به پنل',
    group: 'تنظیمات',
    icon: <Icon name="home" size={20} flip />,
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
  const router = useRouter();
  const label = userContactLabel(user);

  return (
    <>
      {process.env.NEXT_PUBLIC_DISABLE_BFCACHE_GUARD === '1' ? null : <BfcacheGuard />}
      <AppShell
        shellVariant="admin"
        title="مدیریت دایرکتورا"
        brand={<ShellBrand href="/admin" compact />}
        nav={nav}
        currentPath={pathname}
        breadcrumb={[{ label: 'مدیریت' }]}
        sidebarFooter={
          <div className="flex flex-col gap-2">
            <SidebarLogoutButton />
            <Link
              href="/"
              className="text-center text-sm text-[color:var(--ink-200)] underline-offset-4 hover:text-[color:var(--ink-0)] hover:underline"
            >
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
        userControl={<ShellUserMenu label={label} settingsHref="/app/settings" subtitle={null} />}
        onNavigate={(href) => router.push(href)}
      >
        {children}
      </AppShell>
    </>
  );
}