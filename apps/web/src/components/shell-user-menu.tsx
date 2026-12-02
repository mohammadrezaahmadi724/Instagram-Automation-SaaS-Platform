'use client';

import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  ThemeToggle,
} from '@directora/ui';
import { CreditCard, LogOut, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { logoutAndRedirect } from '../auth/client-auth';

export function ShellUserMenu({
  label,
  subtitle,
  settingsHref = '/app/settings',
}: {
  label: string;
  subtitle?: string | null;
  settingsHref?: string;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="gap-2 pe-3 ps-2"
          aria-haspopup="menu"
          data-testid="shell-user-menu"
        >
          <Avatar name={label} size="sm" />
          <span className="hidden max-w-28 truncate text-sm font-medium sm:inline">
            <bdi dir="ltr">{label}</bdi>
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-64">
        <div className="border-b border-border px-3 py-2.5">
          <div className="flex items-center gap-2">
            <Avatar name={label} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                <bdi dir="ltr">{label}</bdi>
              </p>
              {subtitle ? <p className="truncate text-xs text-muted">{subtitle}</p> : null}
            </div>
          </div>
        </div>
        <DropdownMenuItem className="gap-2" onSelect={() => router.push('/app/orders')}>
          <CreditCard className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          <span>سفارش‌ها</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onSelect={() => router.push('/app/billing')}>
          <CreditCard className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          <span>اشتراک و پرداخت</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onSelect={() => router.push('/app/settings/accounts')}>
          <Shield className="size-4" aria-hidden="true" />
          <span>حساب‌های متصل</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onSelect={() => router.push('/app/settings/security')}>
          <Shield className="size-4" aria-hidden="true" />
          <span>امنیت و دستگاه‌ها</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onSelect={() => router.push(settingsHref)}>
          <Shield className="size-4" aria-hidden="true" />
          <span>تنظیمات</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="gap-2"
          onSelect={() => {
            void logoutAndRedirect().catch(() => undefined);
          }}
        >
          <LogOut className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          <span>خروج از حساب</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="px-2 py-2">
          <p className="mb-2 px-1 text-xs text-muted">تم</p>
          <ThemeToggle />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}