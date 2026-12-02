import { consentStats } from '../../../../src/marketing/consent-service';

export const dynamic = 'force-dynamic';

export default async function AdminConsentPage() {
  const stats = (await consentStats()) ?? { granted: {}, smsOptOuts: 0, emailSuppressions: 0 };
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">رضایت و لغو عضویت</h1>
      <p className="text-sm text-muted">
        همگام‌سازی خودکار «لغو۱۱» به سرویس‌دهنده بستگی دارد؛ در صورت نیاز فهرست لغو را دستی درون‌ریزی کنید.
      </p>
      <dl className="grid gap-2 text-sm md:grid-cols-2">
        {Object.entries(stats.granted).map(([key, value]) => (
          <div key={key} className="rounded-lg border border-border p-3">
            <dt className="text-muted">{key}</dt>
            <dd className="text-xl font-semibold">{value}</dd>
          </div>
        ))}
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted">لغو پیامک (SmsOptOut)</dt>
          <dd className="text-xl font-semibold">{stats.smsOptOuts}</dd>
        </div>
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted">suppression ایمیل</dt>
          <dd className="text-xl font-semibold">{stats.emailSuppressions}</dd>
        </div>
      </dl>
    </div>
  );
}