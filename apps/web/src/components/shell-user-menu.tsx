'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@directora/ui';
import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { logoutAndRedirect } from '../auth/client-auth';

export function ShellUserMenu({
  label,
  settingsHref = '/app/settings',
  showProfileLink = true,
}: {
  label: string;
  settingsHref?: string;
  showProfileLink?: boolean;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline">
          <bdi dir="ltr">{label}</bdi>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {showProfileLink ? (
          <DropdownMenuItem onSelect={() => router.push(settingsHref)}>پروفایل و امنیت</DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => router.push('/')}>بازگشت به سایت</DropdownMenuItem>
        <DropdownMenuItem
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