import { Icon } from '@directora/ui';

const limits = [
  'پیام خودکار فقط داخل پنجرهٔ ۲۴ ساعته پس از آخرین پیام کاربر',
  'Private Reply هر کامنت: یک‌بار تا ۷ روز (لایو فقط هنگام پخش)',
  'Ice Breaker / سوالات متداول: حداکثر ۴ مورد',
  'دکمه روی قالب Generic: حداکثر ۳',
  'متن پاسخ تا ۱۰۰۰ کاراکتر؛ عکس تا ۸MB؛ ویدیو/صدا تا ۲۵MB',
] as const;

export function MetaLimitsCallout({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      className="rounded-lg border border-border bg-surface-sunken p-3 text-sm text-muted"
      aria-label="محدودیت‌های Meta"
    >
      <p className="mb-2 flex items-center gap-2 font-medium text-foreground">
        <Icon name="help" size={16} aria-hidden="true" />
        محدودیت‌های رسمی Meta
      </p>
      {compact ? (
        <p>پنجرهٔ ۲۴س، یک Private Reply در ۷ روز، حداکثر ۳ دکمه و ۴ Ice Breaker.</p>
      ) : (
        <ul className="list-disc space-y-1 ps-5">
          {limits.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </aside>
  );
}