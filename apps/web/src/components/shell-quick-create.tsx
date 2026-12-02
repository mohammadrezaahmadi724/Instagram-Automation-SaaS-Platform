'use client';

import { Button, Dialog, DialogContent, Icon } from '@directora/ui';
import Link from 'next/link';
import { useState } from 'react';

const automationQuickCreate = [
  {
    trigger: 'POST_COMMENT',
    label: 'پاسخ به کامنت پست یا ریلز',
    description: 'کلیدواژه در کامنت → پاسخ عمومی یا دایرکت',
  },
  {
    trigger: 'LIVE_COMMENT',
    label: 'پاسخ به کامنت لایو',
    description: 'فقط هنگام پخش زنده',
  },
  {
    trigger: 'DM',
    label: 'پاسخ به دایرکت',
    description: 'پیام ورودی در اینباکس',
  },
  {
    trigger: 'STORY_REPLY',
    label: 'پاسخ به ریپلای استوری',
    description: 'واکنش به استوری شما',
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
        title="ایجاد سریع دستور"
        description="یک نوع رویداد انتخاب کنید؛ جزئیات را در صفحهٔ بعد پر می‌کنید."
      >
        <ul className="flex flex-col gap-2">
          {automationQuickCreate.map((item) => (
            <li key={item.trigger}>
              <Link
                href={`/app/automations/new?trigger=${item.trigger}`}
                className="flex flex-col gap-0.5 rounded-lg border border-border px-3 py-2.5 text-start hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => setOpen(false)}
              >
                <span className="text-sm font-medium">{item.label}</span>
                <span className="text-xs text-muted">{item.description}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/app/automations/new"
              className="flex flex-col gap-0.5 rounded-lg border border-dashed border-border px-3 py-2.5 text-start hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => setOpen(false)}
            >
              <span className="text-sm font-medium">دستور سفارشی…</span>
              <span className="text-xs text-muted">همهٔ گزینه‌ها در فرم کامل</span>
            </Link>
          </li>
        </ul>
      </DialogContent>
    </Dialog>
  </>
  );
}