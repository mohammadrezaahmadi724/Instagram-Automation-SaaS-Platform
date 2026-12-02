import Link from 'next/link';
import { listSmsLogs } from '../../../../../src/admin/sms-service';

export const dynamic = 'force-dynamic';

export default async function SmsLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? '1'));
  const data = (await listSmsLogs({ page })) ?? { logs: [], total: 0, page: 1 };

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/messaging/sms" className="text-link text-sm">
        بازگشت به درگاه‌ها
      </Link>
      <h1 className="text-2xl font-bold">لاگ پیامک</h1>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full text-sm">
          <thead className="bg-muted/40 text-start">
            <tr>
              <th className="px-3 py-2">زمان</th>
              <th className="px-3 py-2">نوع</th>
              <th className="px-3 py-2">وضعیت</th>
              <th className="px-3 py-2">مقصد</th>
              <th className="px-3 py-2">درگاه</th>
              <th className="px-3 py-2">خطا</th>
            </tr>
          </thead>
          <tbody>
            {data.logs.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-3 py-2">{new Date(row.createdAt).toLocaleString('fa-IR')}</td>
                <td className="px-3 py-2">{row.kind}</td>
                <td className="px-3 py-2">{row.status}</td>
                <td className="px-3 py-2" dir="ltr">
                  {row.toMasked}
                </td>
                <td className="px-3 py-2">{row.providerLabel}</td>
                <td className="px-3 py-2 text-danger">{row.errorMessage ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3 text-sm">
        {page > 1 ? (
          <Link href={`/admin/messaging/sms/logs?page=${page - 1}`} className="text-link">
            صفحه قبل
          </Link>
        ) : null}
        {data.total > page * 30 ? (
          <Link href={`/admin/messaging/sms/logs?page=${page + 1}`} className="text-link">
            صفحه بعد
          </Link>
        ) : null}
      </div>
    </div>
  );
}