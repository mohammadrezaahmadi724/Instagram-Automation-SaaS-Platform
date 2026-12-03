import { formatRialAsToman, toPersianDigits } from '@directora/core';
import type { Metadata } from 'next';
import Link from 'next/link';
import { listPlans } from '../../src/admin/service';
import { MarketingShell } from '../../src/marketing/shell';
import { loadMarketingPageProps } from '../../src/marketing/marketing-page-props';

export const metadata: Metadata = {
  title: 'قیمت‌ها | دایرکتورا',
  description: 'تعرفهٔ اشتراک دایرکتورا به تومان.',
};

export default async function PricingPage() {
  const [{ loggedIn, publicSite }, plans] = await Promise.all([
    loadMarketingPageProps(),
    listPlans(),
  ]);
  const active = (plans ?? []).filter((plan) => plan.isActive && plan.code !== 'FREE_TRIAL');
  return (
    <MarketingShell loggedIn={loggedIn} publicSite={publicSite}>
      <article className="mx-auto w-full max-w-4xl px-4 py-10">
        <h1 className="text-3xl font-bold">تعرفه‌ها</h1>
        <p className="mt-2 text-muted">
          مبالغ به تومان است.{' '}
          <Link href="/refund-policy" className="text-link">
            شرایط خرید و بازگشت وجه
          </Link>
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {active.map((plan) => (
            <div key={plan.id} className="rounded-lg border border-border bg-surface p-6">
              <h2 className="text-xl font-semibold">{plan.nameFa}</h2>
              <p className="mt-2 text-2xl font-bold text-primary">
                {formatRialAsToman(BigInt(plan.priceRial))}
              </p>
              <p className="mt-1 text-sm text-muted">
                مدت: {toPersianDigits(String(plan.durationDays))} روز
              </p>
              <Link href="/signup" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground">
                شروع
              </Link>
            </div>
          ))}
        </div>
      </article>
    </MarketingShell>
  );
}