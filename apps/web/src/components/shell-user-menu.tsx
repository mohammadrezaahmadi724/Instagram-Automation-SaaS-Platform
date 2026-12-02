'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Icon,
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
        <Button type="button" variant="outline" aria-haspopup="menu">
          <bdi dir="ltr">{label}</bdi>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <div className="border-b border-border px-3 py-2">
          <p className="truncate text-sm font-semibold text-foreground">
            <bdi dir="ltr">{label}</bdi>
          </p>
          {subtitle ? <p className="truncate text-xs text-muted">{subtitle}</p> : null}
        </div>
        <DropdownMenuItem className="gap-2" onSelect={() => router.push('/app/billing')}>
          <CreditCard className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          <span>سفارش‌ها و تراکنش‌ها</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onSelect={() => router.push('/app/instagram')}>
          <Icon name="instagram" size={16} />
          <span>حساب‌های متصل</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onSelect={() => router.push(settingsHref)}>
          <Shield className="size-4" aria-hidden="true" />
          <span>امنیت حساب</span>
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}