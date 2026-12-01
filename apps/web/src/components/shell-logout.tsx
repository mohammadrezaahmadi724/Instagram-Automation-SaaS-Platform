'use client';

import { Button } from '@directora/ui';
import { LogOut } from 'lucide-react';
import { logoutAndRedirect } from '../auth/client-auth';

export function SidebarLogoutButton({ className }: { className?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      className={className ?? 'w-full justify-start gap-2'}
      aria-label="خروج از حساب"
      onClick={() => {
        void logoutAndRedirect().catch(() => undefined);
      }}
    >
      <LogOut className="size-5 rtl:-scale-x-100" aria-hidden="true" />
      <span>خروج از حساب</span>
    </Button>
  );
}