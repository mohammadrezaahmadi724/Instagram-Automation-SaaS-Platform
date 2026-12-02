'use client';

import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { cn } from '../../lib/cn';

export type CommandPaletteItem = {
  href: string;
  label: string;
  group?: string;
  keywords?: string;
};

function normalizeQuery(value: string) {
  return value.trim().toLowerCase();
}

export function CommandPalette({
  items,
  open,
  onOpenChange,
  onNavigate,
  searchFetcher,
}: {
  items: CommandPaletteItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Client navigation; default is full navigation */
  onNavigate?: (href: string) => void;
  /** Optional server search (contacts, rules) when query length ≥ 2 */
  searchFetcher?: (query: string) => Promise<CommandPaletteItem[]>;
}) {
  const [query, setQuery] = useState('');
  const [remoteItems, setRemoteItems] = useState<CommandPaletteItem[]>([]);

  const navigate = useCallback(
    (href: string) => {
      onOpenChange(false);
      setQuery('');
      if (onNavigate) onNavigate(href);
      else window.location.assign(href);
    },
    [onOpenChange, onNavigate],
  );

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!searchFetcher || query.trim().length < 2) {
      setRemoteItems([]);
      return;
    }
    const needle = query.trim();
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void searchFetcher(needle).then((found) => {
        if (!cancelled) setRemoteItems(found);
      });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, searchFetcher]);

  const q = normalizeQuery(query);
  const filtered = useMemo(
    () =>
      items.filter((item) => {
        if (!q) return true;
        const hay = `${item.label} ${item.group ?? ''} ${item.keywords ?? ''}`.toLowerCase();
        return hay.includes(q);
      }),
    [items, q],
  );

  const merged = useMemo(() => {
    if (!remoteItems.length) return filtered;
    const seen = new Set(filtered.map((item) => item.href));
    const extra = remoteItems.filter((item) => !seen.has(item.href));
    return [...filtered, ...extra];
  }, [filtered, remoteItems]);

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-overlay/60 motion-reduce:animate-none" />
        <RadixDialog.Content
          aria-describedby={undefined}
          className={cn(
            'fixed inset-x-4 top-[12%] z-50 mx-auto max-w-lg rounded-xl border border-border bg-surface p-0 shadow-lg',
            'focus-visible:outline-none sm:inset-x-auto sm:w-full',
          )}
        >
          <RadixDialog.Title className="sr-only">جستجوی صفحه‌ها</RadixDialog.Title>
          <Command label="جستجوی صفحه‌ها" shouldFilter={false} className="flex flex-col">
            <div className="flex items-center gap-2 border-b border-border px-3">
              <Search className="size-4 shrink-0 text-muted" aria-hidden="true" />
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder="جستجوی صفحه یا بخش…"
                className="min-h-12 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus-visible:outline-none"
              />
              <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-xs text-muted sm:inline">
                Esc
              </kbd>
            </div>
            <Command.List className="max-h-72 overflow-y-auto p-2">
              {merged.map((item) => (
                <Command.Item
                  key={item.href}
                  value={item.href}
                  onSelect={() => navigate(item.href)}
                  className="flex cursor-pointer flex-col gap-0.5 rounded-md px-3 py-2 text-start text-sm aria-selected:bg-surface-sunken"
                >
                  <span className="font-medium text-foreground">{item.label}</span>
                  {item.group ? <span className="text-xs text-muted">{item.group}</span> : null}
                </Command.Item>
              ))}
              <Command.Empty className="px-3 py-6 text-center text-sm text-muted">
                صفحه‌ای پیدا نشد
              </Command.Empty>
            </Command.List>
          </Command>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export function useCommandPaletteShortcut(onOpen: () => void) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.isContentEditable) return;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      const key = event.key.toLowerCase();
      if (key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onOpen]);
}

export function CommandPaletteTrigger({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hidden min-h-10 items-center gap-2 rounded-md border border-border bg-surface-sunken px-3 text-sm text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
    >
      <Search className="size-4" aria-hidden="true" />
      <span className="text-muted">جستجو…</span>
      <kbd className="rounded border border-border px-1.5 py-0.5 text-xs" aria-hidden="true">
        ⌘K
      </kbd>
    </button>
  );
}