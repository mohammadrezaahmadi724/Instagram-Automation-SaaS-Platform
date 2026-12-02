import { formatRialAsToman, toPersianDigits } from '@directora/core';
import { Badge, Icon, PageHeader, StatCard, type StatTrend } from '@directora/ui';
import Link from 'next/link';
import { adminAttentionItems } from '../../src/admin/admin-attention';
import { readMetaAdminStatus } from '../../src/admin/meta-service';
import { adminStats } from '../../src/admin/service';
import { adminDashboardTrends as loadTrends } from '../../src/panel/dashboard-analytics';
import { AdminDashboardChartsLoader } from './admin-dashboard-charts-loader';

export default async function AdminHomePage() {
  const stats = await adminStats();
  const meta = await readMetaAdminStatus();
  const trends = await loadTrends();
  const attention = await adminAttentionItems();
  if (!stats) return <p>داده در دسترس نیست</p>;

  const cards = [
    { label: 'کاربران', value: stats.users, icon: 'users' as const, trend: trends?.usersTrend },
    { label: 'فضاهای کاری', value: stats.workspaces, icon: 'dashboard' as const, trend: null },
    { label: 'حساب‌های متصل', value: stats.connectedAccounts, icon: 'instagram' as const, trend: null },
    { label: 'اشتراک پرداخت‌شده', value: stats.paidSubscriptions, icon: 'billing' as const, trend: null },
    { label: 'فیش در انتظار', value: stats.pendingReceipts, icon: 'receipts' as const, trend: trends?.receiptsTrend },
  ] as const;

  function toTrend(trend: { direction: 'up' | 'down' | 'flat'; delta: string } | null | undefined): StatTrend | null {
    if (!trend) return null;
    return { direction: trend.direction, delta: toPersianDigits(trend.delta) };
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <PageHeader title="داشبورد مدیریت" description="آمار کاربران، پرداخت‌ها و وضعیت یکپارچه‌سازی‌ها" />
      <nav className="flex flex-wrap gap-2 text-sm">
        {[
          { href: '/admin/users', label: 'کاربران' },
          { href: '/admin/receipts', label: 'فیش‌ها' },
          { href: '/admin/integrations/meta', label: 'Meta' },
          { href: '/admin/settings', label: 'تنظیمات' },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="inline-flex min-h-10 items-center rounded-md border border-border px-3 hover:bg-surface-sunken"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map(({ label, value, icon, trend }) => {
          const spark =
            label === 'کاربران' && trends?.signupSparkline?.some((n) => n > 0)
              ? trends.signupSparkline
              : null;
          return (
            <StatCard
              key={label}
              label={label}
              value={toPersianDigits(String(value))}
              icon={<Icon name={icon} size={20} />}
              iconTone={
                label === 'فیش در انتظار' ? 'warning' : label === 'کاربران' ? 'brand' : 'info'
              }
              trend={toTrend(trend)}
              {...(spark ? { sparkline: spark, sparklineSummary: 'ثبت‌نام ۳۰ روز' } : {})}
            />
          );
        })}
        <StatCard
          label="مجموع تأییدشده"
          value={formatRialAsToman(BigInt(stats.approvedAmountRial))}
          icon={<Icon name="receipts" size={20} />}
        />
      </div>
      <section className="rounded-lg border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-lg font-semibold">روند ثبت‌نام (۳۰ روز)</h2>
        <AdminDashboardChartsLoader signupDaily={trends?.signupDaily ?? []} />
      </section>
      {attention.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">نیازمند توجه</h2>
          <ul className="grid gap-3">
            {attention.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="flex flex-col gap-1 rounded-lg border border-border p-4 shadow-sm hover:bg-surface-sunken"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Icon name="audit" size={18} />
                    {item.title}
                    <Badge variant={item.severity === 'danger' ? 'danger' : 'warning'}>
                      {item.severity === 'danger' ? 'مهم' : 'بررسی'}
                    </Badge>
                  </span>
                  <span className="text-sm text-subtle">{item.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <Link
        href="/admin/integrations/meta"
        className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-semibold">
            <Icon name="meta" size={20} />
            اتصال Meta
          </span>
          <Badge variant={meta.connectionComplete ? 'success' : 'warning'}>
            {meta.connectionComplete ? 'آمادهٔ اتصال' : 'ناقص'}
          </Badge>
        </div>
        <span className="text-sm text-subtle">راهنما، آدرس‌ها و تست webhook</span>
      </Link>
      <Link href="/admin/receipts" className="inline-flex min-h-11 items-center gap-2 text-link">
        <Icon name="receipts" size={18} />
        فیش‌های در انتظار
      </Link>
    </div>
  );
}
