import { formatRialAsToman, toPersianDigits } from '@directora/core';
import { Badge, StatCard } from '@directora/ui';
import Link from 'next/link';
import { readMetaAdminStatus } from '../../src/admin/meta-service';
import { adminStats } from '../../src/admin/service';

export default async function AdminHomePage() {
  const stats = await adminStats();
  const meta = readMetaAdminStatus();
  if (!stats) return <p>داده در دسترس نیست</p>;
  const cards = [
    ['کاربران', stats.users],
    ['فضاهای کاری', stats.workspaces],
    ['حساب‌های متصل', stats.connectedAccounts],
    ['اشتراک پرداخت‌شده', stats.paidSubscriptions],
    ['فیش در انتظار', stats.pendingReceipts],
  ] as const;
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-bold">داشبورد مدیریت</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map(([label, value]) => (
          <StatCard key={label} label={label} value={toPersianDigits(String(value))} />
        ))}
        <StatCard
          label="مجموع تأییدشده"
          value={formatRialAsToman(BigInt(stats.approvedAmountRial))}
        />
      </div>
      <Link
        href="/admin/settings/meta"
        className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">اتصال Meta</span>
          <Badge variant={meta.connectionComplete ? 'success' : 'warning'}>
            {meta.connectionComplete ? 'آمادهٔ اتصال' : 'ناقص'}
          </Badge>
        </div>
        <span className="text-sm text-subtle">راهنما، آدرس‌ها و تست webhook</span>
      </Link>
      <Link href="/admin/receipts" className="inline-flex min-h-11 items-center text-link">
        فیش‌های در انتظار
      </Link>
    </div>
  );
}
