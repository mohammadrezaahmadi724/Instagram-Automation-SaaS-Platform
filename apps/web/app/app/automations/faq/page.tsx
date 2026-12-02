import { MetaLimitsCallout } from '../../../../src/components/meta-limits-callout';
import { IceBreakerEditor } from '../../../../src/components/ice-breaker-editor';

export default function AutomationsFaqPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">سوالات متداول (Ice Breaker)</h1>
      <MetaLimitsCallout />
      <p className="text-sm text-muted leading-relaxed">
        Ice Breakerهای رسمی اینستاگرام حداکثر <strong>۴ سوال</strong> دارند. سوالات زیر در workspace ذخیره
        می‌شوند؛ انتشار به Graph در حالت <code className="text-xs">mock</code> شبیه‌سازی می‌شود.
      </p>
      <IceBreakerEditor />
    </div>
  );
}