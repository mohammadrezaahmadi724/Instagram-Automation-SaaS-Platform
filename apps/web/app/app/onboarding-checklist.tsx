'use client';

import { toPersianDigits } from '@directora/core';
import { Button, Icon, toast } from '@directora/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { postWithCsrf } from '../../src/auth/client-auth';
import type { OnboardingStep } from '../../src/panel/onboarding-progress';

export function OnboardingChecklist({
  steps,
  percent,
  complete,
  dismissed,
}: {
  steps: OnboardingStep[];
  percent: number;
  complete: boolean;
  dismissed: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(!dismissed && !complete);
  const [collapsed, setCollapsed] = useState(false);

  if (!open) return null;

  async function dismissLater() {
    const response = await postWithCsrf('/api/account/onboarding-dismiss');
    if (!response.ok) {
      toast.error('ذخیره ممکن نشد');
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <section className="rounded-lg border border-border bg-surface p-4 shadow-sm motion-safe:animate-in motion-reduce:animate-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon name="dashboard" size={20} />
          <h2 className="text-lg font-semibold">شروع سریع</h2>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => setCollapsed((v) => !v)}>
            {collapsed ? 'باز کردن' : 'جمع کردن'}
          </Button>
          <Button type="button" variant="outline" onClick={() => void dismissLater()}>
            بعداً
          </Button>
        </div>
      </div>
      {!collapsed ? (
        <>
          <p className="mt-2 text-sm text-subtle" aria-live="polite">
            {complete
              ? 'تبریک! همهٔ گام‌های ضروری انجام شد.'
              : `${toPersianDigits(String(percent))}٪ از مسیر راه‌اندازی تکمیل شده است.`}
          </p>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-surface-sunken"
            role="progressbar"
            aria-label="پیشرفت چک‌لیست راه‌اندازی"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-primary transition-all motion-reduce:transition-none"
              style={{ width: `${percent}%` }}
            />
          </div>
          <ol className="mt-4 flex flex-col gap-2">
            {steps.map((step) => (
              <li key={step.id} className="flex items-center gap-2 text-sm">
                <Icon
                  name={step.done ? 'check' : 'pending'}
                  size={16}
                  className={step.done ? 'text-success' : 'text-muted'}
                  label={step.done ? 'انجام‌شده' : 'در انتظار'}
                />
                <Link href={step.href} className="text-link">
                  {step.title}
                </Link>
                {step.optional ? <span className="text-xs text-muted">(اختیاری)</span> : null}
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </section>
  );
}
