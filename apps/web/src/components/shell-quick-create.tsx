'use client';

import { Button, Dialog, DialogContent, Icon } from '@directora/ui';
import Link from 'next/link';
import { useState } from 'react';

const commandKinds = [
  {
    kind: 'auto',
    href: '/app/automations/new?kind=auto',
    label: 'پاسخ خودکار',
    description: 'ویزارد دو مرحله‌ای با پیش‌نمایش گوشی',
    enabled: true,
  },
  {
    kind: 'form',
    href: '/app/automations/new?kind=form',
    label: 'فرم‌ساز',
    description: 'سوالات چندمرحله‌ای در دایرکت (پیکربندی ذخیره‌شده)',
    enabled: true,
  },
  {
    kind: 'showcase',
    href: '/app/automations/new?kind=showcase',
    label: 'ویترین‌ساز',
    description: 'کارت محصول Generic Template (پیکربندی ذخیره‌شده)',
    enabled: true,
  },
  {
    kind: 'faq',
    href: '/app/automations/faq',
    label: 'سوالات متداول',
    description: 'Ice Breaker رسمی (حداکثر ۴ سوال)',
    enabled: true,
  },
  {
    kind: 'payment',
    href: '/app/automations/new?kind=payment',
    label: 'دستور پرداخت',
    description: 'راهنمای کارت‌به‌کارت در دایرکت (mock)',
    enabled: true,
  },
] as const;

export function ShellQuickCreate() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        size="sm"
        className="hidden sm:inline-flex"
        data-testid="quick-create-trigger"
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" size={16} aria-hidden="true" />
        ایجاد سریع
      </Button>
      <Button
        type="button"
        size="icon"
        variant="outline"
        className="sm:hidden"
        aria-label="ایجاد سریع"
        data-testid="quick-create-trigger-mobile"
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" size={18} aria-hidden="true" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title="چه دستوری می‌سازید؟"
          description="پنج نوع دستور مطابق Directam؛ موارد غیرفعال در فاز بعدی تکمیل می‌شوند."
        >
          <ul className="flex flex-col gap-2">
            {commandKinds.map((item) => (
              <li key={item.kind}>
                {item.enabled ? (
                  <Link
                    href={item.href}
                    className="flex flex-col gap-0.5 rounded-lg border border-border px-3 py-2.5 text-start hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => setOpen(false)}
                  >
                    <span className="text-sm font-medium">{item.label}</span>
                    <span className="text-xs text-muted">{item.description}</span>
                  </Link>
                ) : (
                  <div
                    className="flex flex-col gap-0.5 rounded-lg border border-dashed border-border bg-surface-sunken/50 px-3 py-2.5 text-start opacity-80"
                    aria-disabled="true"
                  >
                    <span className="text-sm font-medium">{item.label}</span>
                    <span className="text-xs text-muted">{item.description}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}