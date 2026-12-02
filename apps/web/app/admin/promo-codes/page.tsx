import { PromoCodesPanel } from './promo-codes-panel';

export default function AdminPromoCodesPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <h1 className="text-3xl font-bold">کدهای تخفیف</h1>
      <p className="text-sm text-muted">مدیریت `BillingPromoCode` برای checkout کاربر (فاز 07d-1).</p>
      <PromoCodesPanel />
    </div>
  );
}