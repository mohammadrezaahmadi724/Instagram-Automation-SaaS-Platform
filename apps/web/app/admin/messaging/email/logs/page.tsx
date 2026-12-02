import Link from 'next/link';
import { listEmailMessageLogs } from '../../../../../src/admin/email-service';

export const dynamic = 'force-dynamic';

export default async function AdminEmailLogsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? '1') || 1);
  const logs = (await listEmailMessageLogs(page)) ?? { rows: [], total: 0, page: 1, pageSize: 40 };
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/messaging/email" className="text-link text-sm">
        بازگشت به درگاه ایمیل
      </Link>
      <h1 className="text-2xl font-bold">لاگ ایمیل</h1>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-right text-muted">
            <th className="p-2">زمان</th>
            <th className="p-2">گیرنده</th>
            <th className="p-2">رویداد</th>
            <th className="p-2">وضعیت</th>
          </tr>
        </thead>
        <tbody>
          {logs.rows.map((row) => (
            <tr key={row.id} className="border-t border-border">
              <td className="p-2">{row.createdAt}</td>
              <td className="p-2" dir="ltr">
                {row.toEmail}
              </td>
              <td className="p-2">{row.eventKey ?? row.kind}</td>
              <td className="p-2">{row.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex gap-4 text-sm">
        {page > 1 ? (
          <Link href={`/admin/messaging/email/logs?page=${page - 1}`} className="text-link">
            قبلی
          </Link>
        ) : null}
        {page * logs.pageSize < logs.total ? (
          <Link href={`/admin/messaging/email/logs?page=${page + 1}`} className="text-link">
            بعدی
          </Link>
        ) : null}
      </div>
    </div>
  );
}