'use client';

import { toPersianDigits } from '@directora/core';
import {
  AppShell,
  Button,
  Dialog,
  DialogContent,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Icon,
  Input,
  type ShellNavItem,
} from '@directora/ui';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { userContactLabel } from '../../src/auth/phone';
import type { PublicUser, PublicWorkspace } from '../../src/auth/service';
import { BfcacheGuard } from '../../src/components/bfcache-guard';
import { ShellUserMenu } from '../../src/components/shell-user-menu';
import { SidebarLogoutButton } from '../../src/components/shell-logout';
import { ShellBrand } from '../../src/components/shell-brand';
import { ShellQuickCreate } from '../../src/components/shell-quick-create';

const nav: ShellNavItem[] = [
  { href: '/app', label: 'داشبورد', group: 'کار', icon: <Icon name="dashboard" size={20} /> },
  {
    href: '/app/instagram',
    label: 'اینستاگرام',
    group: 'کار',
    icon: <Icon name="instagram" size={20} />,
  },
  {
    href: '/app/automations',
    label: 'دستورها',
    group: 'کار',
    icon: <Icon name="automations" size={20} />,
  },
  { href: '/app/logs', label: 'گزارش', group: 'کار', icon: <Icon name="logs" size={20} /> },
  {
    href: '/app/billing',
    label: 'اشتراک',
    group: 'سامانه',
    icon: <Icon name="billing" size={20} />,
  },
  { href: '/app/help', label: 'راهنما', group: 'سامانه', icon: <Icon name="help" size={20} /> },
  {
    href: '/app/settings',
    label: 'تنظیمات',
    group: 'سامانه',
    icon: <Icon name="settings" size={20} />,
  },
];

const titles: Record<string, string> = {
  '/app': 'داشبورد',
  '/app/instagram': 'اینستاگرام',
  '/app/automations': 'دستورها',
  '/app/logs': 'گزارش ارسال',
  '/app/billing': 'اشتراک',
  '/app/help': 'راهنما',
  '/app/settings': 'تنظیمات',
};

export type PanelPlanBadge = {
  nameFa: string;
  status: string;
  trialDaysLeft: number | null;
};

export function PanelShell({
  user,
  workspace,
  workspaces,
  isSuperAdmin = false,
  planBadge = null,
  instagramUsername = null,
  children,
}: {
  user: PublicUser;
  workspace: PublicWorkspace;
  workspaces: PublicWorkspace[];
  isSuperAdmin?: boolean;
  planBadge?: PanelPlanBadge | null;
  instagramUsername?: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const title = titles[pathname] ?? 'داشبورد';
  const label = userContactLabel(user);

  async function createWorkspace() {
    setError('');
    const response = await fetch('/api/workspaces', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ساخت فضای کاری ممکن نشد');
      return;
    }
    setName('');
    setCreating(false);
    router.refresh();
  }

  return (
    <>
      {process.env.NEXT_PUBLIC_DISABLE_BFCACHE_GUARD === '1' ? null : <BfcacheGuard />}
      <AppShell
        title={workspace.name}
        brand={<ShellBrand href="/app" />}
        nav={
          isSuperAdmin
            ? [
                ...nav,
                {
                  href: '/admin',
                  label: 'پنل مدیریت',
                  group: 'سامانه',
                  icon: <Icon name="admin" size={20} label="مدیریت سیستم" />,
                },
              ]
            : nav
        }
        currentPath={pathname}
        breadcrumb={[{ label: 'پنل', href: '/app' }, { label: title }]}
        sidebarFooter={<SidebarLogoutButton />}
        workspaceControl={
          <>
            {planBadge ? (
              <Link
                href="/app/billing"
                className="hidden items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-surface-sunken md:inline-flex"
              >
                <span>{planBadge.nameFa}</span>
                {planBadge.status === 'TRIAL' && planBadge.trialDaysLeft !== null ? (
                  <span className="text-muted">
                    {toPersianDigits(String(planBadge.trialDaysLeft))} روز مانده
                  </span>
                ) : null}
              </Link>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline">
                  {workspace.name}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {workspaces.map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    onSelect={() => {
                      void fetch('/api/workspaces/switch', {
                        method: 'POST',
                        headers: { 'content-type': 'application/json' },
                        body: JSON.stringify({ workspaceId: item.id }),
                      }).then(() => router.refresh());
                    }}
                  >
                    {item.name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onSelect={() => setCreating(true)}>
                  ساخت فضای کاری جدید
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
        userControl={
          <ShellUserMenu
            label={label}
            subtitle={instagramUsername ? `@${instagramUsername}` : null}
          />
        }
        headerActions={<ShellQuickCreate />}
        onNavigate={(href) => router.push(href)}
      >
        {children}
      </AppShell>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent
          title="فضای کاری جدید"
          description="اشتراک آزمایشی فقط برای اولین فضا ساخته می‌شود."
        >
          <Input
            aria-label="نام فضای کاری جدید"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button type="button" onClick={() => void createWorkspace()}>
            ساخت
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}