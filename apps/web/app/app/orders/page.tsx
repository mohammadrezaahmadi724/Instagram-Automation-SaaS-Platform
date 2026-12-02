import { PhasePlaceholder } from '../../../src/components/phase-placeholder';

export default function OrdersPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-bold">سفارش‌ها</h1>
      <PhasePlaceholder
        title="سفارشی ثبت نشده"
        description="تب وضعیت (تأیید، در انتظار، لغو) و جزئیات سفارش در"
        phase="07c-2"
        primaryHref="/app/billing"
        primaryLabel="خرید اشتراک"
      />
    </div>
  );
}