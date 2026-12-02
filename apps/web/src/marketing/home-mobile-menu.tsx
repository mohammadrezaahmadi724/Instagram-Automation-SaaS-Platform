'use client';

import { Icon, ThemeToggle } from '@directora/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export type HomeNavLink = { href: string; label: string };

export function HomeMobileMenu({
  links,
  loginHref,
  loginLabel,
}: {
  links: HomeNavLink[];
  loginHref: string;
  loginLabel: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <div className="flex items-center gap-2 md:hidden">
        <Link
          href={loginHref}
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground"
        >
          {loginLabel}
        </Link>
        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-surface"
          aria-expanded={open}
          aria-controls="home-mobile-drawer"
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name="bars" size={20} label={open ? 'بستن منو' : 'باز کردن منو'} />
        </button>
      </div>
      {open ? <HomeMobileDrawer links={links} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function HomeMobileDrawer({ links, onClose }: { links: HomeNavLink[]; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#021739]/40 backdrop-blur-sm md:hidden"
      role="presentation"
      onClick={onClose}
    >
      <nav
        id="home-mobile-drawer"
        className="absolute right-0 top-0 flex h-full w-[min(100%,20rem)] flex-col gap-1 border-l border-border bg-background p-4 shadow-xl"
        aria-label="منوی صفحهٔ اصلی"
        onClick={(e) => e.stopPropagation()}
      >
        <DrawerHeader onClose={onClose} />
        <ul className="mt-4 flex flex-col gap-1 overflow-y-auto text-sm">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex min-h-11 items-center rounded-md px-3 hover:bg-surface-sunken"
                onClick={onClose}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-auto border-t border-border pt-4">
          <ThemeToggle />
        </div>
      </nav>
    </div>
  );
}

function DrawerHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-bold">منو</span>
      <button type="button" className="min-h-11 min-w-11 rounded-md hover:bg-surface-sunken" onClick={onClose} aria-label="بستن">
        <Icon name="plus" size={20} className="rotate-45" />
      </button>
    </div>
  );
}