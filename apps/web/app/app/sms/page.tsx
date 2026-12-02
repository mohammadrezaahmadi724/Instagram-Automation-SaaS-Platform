import { PhasePlaceholder } from '../../../src/components/phase-placeholder';

export default function SmsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-bold">پیامک</h1>
      <PhasePlaceholder
        title="ارسال پیامک داخلی"
        description="اتصال به ارائه‌دهندهٔ پیکربندی‌شده در پنل مدیر و ارسال به مخاطبین دارای موبایل در"
        phase="07c-2"
      />
    </div>
  );
}