import { formatJalali } from '@directora/core';
import { getPrisma } from '@directora/db';

export default async function AdminAuditPage() {
  const url = process.env.DATABASE_URL;
  const rows = url
    ? await getPrisma(url).auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { actor: { select: { displayName: true, email: true, phoneE164: true } } },
      })
    : [];
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-bold">ثبت رویدادها</h1>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full text-sm">
          <thead className="bg-surface-sunken">
            <tr>
              <th className="px-3 py-2 text-start">زمان</th>
              <th className="px-3 py-2 text-start">اقدام</th>
              <th className="px-3 py-2 text-start">هدف</th>
              <th className="px-3 py-2 text-start">اقدام‌کننده</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-3 py-2">{formatJalali(row.createdAt)}</td>
                <td className="px-3 py-2">{row.action}</td>
                <td className="px-3 py-2">
                  {row.targetType}
                  {row.targetId ? ` / ${row.targetId}` : ''}
                </td>
                <td className="px-3 py-2">
                  {row.actor?.displayName ?? row.actor?.email ?? row.actor?.phoneE164 ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}