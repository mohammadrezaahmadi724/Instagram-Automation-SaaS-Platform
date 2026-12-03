'use client';

import { ChevronDown, Menu, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { Popover } from 'radix-ui';
import { Fragment, useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { popupClass } from '../../lib/controls';
import { cn } from '../../lib/cn';
import { Button } from '../button';
import { Sheet, SheetContent, SheetBody } from '../sheet';
import { ThemeToggle } from '../theme-toggle';
import { TooltipProvider } from '../tooltip';
import { Breadcrumb, type BreadcrumbItem } from './breadcrumb';
import {
  CommandPalette,
  CommandPaletteTrigger,
  useCommandPaletteShortcut,
  type CommandPaletteItem,
} from './command-palette';

export type ShellNavItem = {
  href: string;
  label: string;
  group: string;
  icon: ReactNode;
};

const storageKey = 'directora.sidebar.collapsed';
const groupsStorageKey = 'directora.sidebar.groups.v1';

function readGroupFolded(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(groupsStorageKey) ?? '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function AppShell({
  title,
  nav,
  currentPath,
  breadcrumb,
  workspaceControl,
  userControl,
  sidebarFooter,
  shellVariant = 'user',
  brand,
  commandItems,
  commandSearchFetcher,
  headerActions,
  onNavigate,
  children,
}: {
  title: string;
  nav: ShellNavItem[];
  currentPath: string;
  breadcrumb?: BreadcrumbItem[];
  workspaceControl?: ReactNode;
  userControl?: ReactNode;
  sidebarFooter?: ReactNode;
  brand?: ReactNode;
  commandItems?: CommandPaletteItem[];
  commandSearchFetcher?: (query: string) => Promise<CommandPaletteItem[]>;
  /** Extra controls in top bar (e.g. quick-create) before search */
  headerActions?: ReactNode;
  onNavigate?: (href: string) => void;
  /** Admin shell: ink sidebar + cyan active rail */
  shellVariant?: 'user' | 'admin';
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [groupFolded, setGroupFolded] = useState<Record<string, boolean>>({});
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(storageKey) === '1');
    setGroupFolded(readGroupFolded());
  }, []);

  const openPalette = useCallback(() => setPaletteOpen(true), []);
  useCommandPaletteShortcut(openPalette);

  const paletteItems = commandItems ?? nav.map((item) => ({
    href: item.href,
    label: item.label,
    group: item.group,
  }));

  function toggleCollapsed() {
    setCollapsed((value) => {
      const next = !value;
      window.localStorage.setItem(storageKey, next ? '1' : '0');
      return next;
    });
  }

  function toggleGroup(group: string) {
    setGroupFolded((prev) => {
      const next = { ...prev, [group]: !prev[group] };
      window.localStorage.setItem(groupsStorageKey, JSON.stringify(next));
      return next;
    });
  }

  const groups = [...new Set(nav.map((item) => item.group))];

  return (
    <TooltipProvider>
      <div className="min-h-screen overflow-x-clip bg-background text-foreground">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:bg-surface focus:px-3 focus:py-2"
        >
          پرش به محتوا
        </a>
        <div className="flex min-h-screen max-w-full overflow-x-hidden">
          <aside
            data-testid="app-sidebar"
            data-collapsed={collapsed ? 'true' : 'false'}
            data-shell={shellVariant}
            className={cn(
              'group/sidebar hidden shrink-0 flex-col border-e md:flex',
              shellVariant === 'admin'
                ? 'border-[color:var(--ink-800)] bg-[color:var(--ink-900)] text-[color:var(--ink-100)]'
                : 'border-border bg-surface',
              collapsed ? 'w-shell' : 'w-64',
            )}
          >
            {brand ? (
              <div
                className={cn(
                  'flex min-h-14 items-center border-b px-3',
                  shellVariant === 'admin' ? 'justify-center border-[color:var(--ink-800)]' : 'border-border',
                )}
                data-testid="sidebar-brand"
              >
                {brand}
              </div>
            ) : null}
            <SidebarNav
              groups={groups}
              nav={nav}
              currentPath={currentPath}
              collapsed={collapsed}
              shellVariant={shellVariant}
              groupFolded={groupFolded}
              onToggleGroup={toggleGroup}
              onNavigate={() => undefined}
            />
            {sidebarFooter ? (
              <div className="border-t border-border p-2" data-testid="sidebar-footer">
                {sidebarFooter}
              </div>
            ) : null}
            <div className="mt-auto p-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-pressed={collapsed}
                aria-label={collapsed ? 'باز کردن منو' : 'جمع کردن منو'}
                onClick={toggleCollapsed}
              >
                {collapsed ? (
                  <PanelRightOpen className="size-5 rtl:-scale-x-100" aria-hidden="true" />
                ) : (
                  <PanelRightClose className="size-5 rtl:-scale-x-100" aria-hidden="true" />
                )}
              </Button>
            </div>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">
            {shellVariant === 'admin' ? (
              <div
                className="h-1 w-full bg-gradient-to-l from-[var(--blue-600)] to-[var(--cyan-500)]"
                aria-hidden="true"
              />
            ) : null}
            <header
              data-testid="app-topbar"
              className={cn(
                'flex min-h-16 min-w-0 shrink-0 flex-wrap items-center gap-3 overflow-x-clip border-b px-4 lg:h-16 lg:flex-nowrap',
                shellVariant === 'admin' ? 'border-[color:var(--ink-200)] bg-surface' : 'border-border bg-surface',
              )}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="باز کردن منو"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
              <p className="min-w-0 flex-1 truncate text-base font-semibold">{title}</p>
              {headerActions}
              {paletteItems.length > 0 ? <CommandPaletteTrigger onClick={openPalette} /> : null}
              {workspaceControl}
              <ThemeToggle />
              {userControl}
            </header>
            {breadcrumb ? (
              <div className="px-4 pt-4">
                <Breadcrumb items={breadcrumb} />
              </div>
            ) : null}
            <main
              id="content"
              tabIndex={-1}
              className="w-full min-w-0 max-w-full flex-1 overflow-x-clip px-4 py-6 focus-visible:outline-none"
            >
              {children}
            </main>
          </div>
        </div>
        {paletteItems.length > 0 ? (
          <CommandPalette
            items={paletteItems}
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            {...(onNavigate ? { onNavigate } : {})}
            {...(commandSearchFetcher ? { searchFetcher: commandSearchFetcher } : {})}
          />
        ) : null}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent title="منو">
            <SheetBody>
              {brand ? <div className="mb-4">{brand}</div> : null}
              <SidebarNav
                groups={groups}
                nav={nav}
                currentPath={currentPath}
                collapsed={false}
                shellVariant={shellVariant}
                groupFolded={groupFolded}
                onToggleGroup={toggleGroup}
                onNavigate={() => setMobileOpen(false)}
              />
              {sidebarFooter ? (
                <div className="mt-4 border-t border-border pt-4">{sidebarFooter}</div>
              ) : null}
            </SheetBody>
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  );
}

function navLinkClass(active: boolean, shellVariant: 'user' | 'admin', collapsed: boolean) {
  return cn(
    'relative flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    shellVariant === 'admin'
      ? active
        ? 'bg-[color:var(--ink-800)] text-[color:var(--cyan-200)] before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-[color:var(--cyan-400)]'
        : 'text-[color:var(--ink-100)] hover:bg-[color:var(--ink-800)]/80'
      : active
        ? 'bg-primary-subtle text-primary-subtle-foreground before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-primary'
        : 'text-foreground hover:bg-surface-sunken',
    collapsed && 'justify-center px-0',
  );
}

function SidebarNav({
  groups,
  nav,
  currentPath,
  collapsed,
  shellVariant,
  groupFolded,
  onToggleGroup,
  onNavigate,
}: {
  groups: string[];
  nav: ShellNavItem[];
  currentPath: string;
  collapsed: boolean;
  shellVariant: 'user' | 'admin';
  groupFolded: Record<string, boolean>;
  onToggleGroup: (group: string) => void;
  onNavigate: () => void;
}) {
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[href]')];
    const index = items.indexOf(document.activeElement as HTMLAnchorElement);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
    items[(next + items.length) % items.length]?.focus();
  }

  return (
    <nav aria-label="اصلی" className="flex flex-col gap-4 p-2" onKeyDown={onKeyDown}>
      {groups.map((group) => {
        const items = nav.filter((item) => item.group === group);
        const folded = Boolean(groupFolded[group]);
        const groupActive = items.some((item) => item.href === currentPath);

        if (collapsed) {
          return (
            <GroupFlyout
              key={group}
              group={group}
              items={items}
              currentPath={currentPath}
              shellVariant={shellVariant}
              onNavigate={onNavigate}
              groupActive={groupActive}
            />
          );
        }

        return (
          <div key={group} className="flex flex-col gap-1">
            <button
              type="button"
              className={cn(
                'flex min-h-9 w-full items-center justify-between gap-2 rounded-md px-3 text-start text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                shellVariant === 'admin' ? 'text-[color:var(--ink-300)]' : 'text-muted',
              )}
              aria-expanded={!folded}
              onClick={() => onToggleGroup(group)}
            >
              <span>{group}</span>
              <ChevronDown
                className={cn(
                  'size-4 shrink-0 transition-transform motion-reduce:transition-none rtl:-scale-x-100',
                  folded && '-rotate-90',
                )}
                aria-hidden="true"
              />
            </button>
            {folded
              ? null
              : items.map((item) => {
                  const active = currentPath === item.href;
                  const link = (
                    <a
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={onNavigate}
                      className={navLinkClass(active, shellVariant, false)}
                    >
                      <span aria-hidden="true">{item.icon}</span>
                      {item.label}
                    </a>
                  );
                  return <Fragment key={item.href}>{link}</Fragment>;
                })}
          </div>
        );
      })}
    </nav>
  );
}

function GroupFlyout({
  group,
  items,
  currentPath,
  shellVariant,
  onNavigate,
  groupActive,
}: {
  group: string;
  items: ShellNavItem[];
  currentPath: string;
  shellVariant: 'user' | 'admin';
  onNavigate: () => void;
  groupActive: boolean;
}) {
  const [open, setOpen] = useState(false);
  const lead = items[0];
  if (!lead) return null;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          title={group}
          aria-label={group}
          aria-haspopup="menu"
          className={cn(
            navLinkClass(groupActive, shellVariant, true),
            'w-full border-0 bg-transparent',
            groupActive && shellVariant === 'user' && 'bg-primary-subtle',
          )}
        >
          <span aria-hidden="true">{lead.icon}</span>
          <span className="sr-only">{group}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className={cn(popupClass, 'z-50 min-w-48 p-2')}
          side="left"
          align="start"
          sideOffset={8}
        >
          <p className="px-2 pb-1 text-xs font-medium text-muted">{group}</p>
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => {
              const active = currentPath === item.href;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setOpen(false);
                      onNavigate();
                    }}
                    className={cn(
                      'flex min-h-10 items-center gap-2 rounded-md px-2 text-sm hover:bg-surface-sunken',
                      active && 'bg-primary-subtle text-primary-subtle-foreground',
                    )}
                  >
                    <span aria-hidden="true">{item.icon}</span>
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ShellSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="در حال بارگذاری پوسته">
      <div className="h-8 w-48 animate-pulse rounded-md bg-surface-sunken motion-reduce:animate-none" />
      <div className="h-4 w-72 animate-pulse rounded-md bg-surface-sunken motion-reduce:animate-none" />
      <div className="h-40 w-full animate-pulse rounded-lg bg-surface-sunken motion-reduce:animate-none" />
    </div>
  );
}