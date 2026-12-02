import { MetaLimitsCallout } from '../../../../src/components/meta-limits-callout';

export default function AutomationsFaqPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">سوالات متداول (Ice Breaker)</h1>
      <MetaLimitsCallout />
      <p className="text-sm text-muted leading-relaxed">
        Ice Breakerهای رسمی اینستاگرام حداکثر <strong>۴ سوال</strong> دارند و فقط از مسیر API
        رسمی Meta تنظیم می‌شوند. ویرایش و انتشار سوالات در مرحله <strong>07c-2</strong> به API
        Graph وصل می‌شود؛ در این مرحله فقط محدودیت‌ها و مسیر از مودال «ایجاد سریع» در دسترس است.
      </p>
    </div>
  );
}