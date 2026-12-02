import { getPrisma } from '@directora/db';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('database is unavailable');
  return getPrisma(url);
}

export async function interactionReport(
  workspaceId: string,
  fromIso: string,
  toIso: string,
) {
  const from = new Date(fromIso);
  const to = new Date(toIso);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return { ok: false as const, error: 'بازهٔ تاریخ نامعتبر است' };
  }
  const client = db();
  const logs = await client.automationLog.findMany({
    where: { workspaceId, createdAt: { gte: from, lte: to } },
    select: { status: true, createdAt: true, ruleId: true },
  });
  const byDay = new Map<string, { success: number; failed: number; other: number }>();
  let success = 0;
  let failed = 0;
  let other = 0;
  for (const log of logs) {
    const key = log.createdAt.toISOString().slice(0, 10);
    const bucket = byDay.get(key) ?? { success: 0, failed: 0, other: 0 };
    if (log.status === 'SUCCESS') {
      success += 1;
      bucket.success += 1;
    } else if (log.status === 'FAILED') {
      failed += 1;
      bucket.failed += 1;
    } else {
      other += 1;
      bucket.other += 1;
    }
    byDay.set(key, bucket);
  }
  const series = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, counts]) => ({ day, ...counts }));
  return {
    ok: true as const,
    data: {
      from: from.toISOString(),
      to: to.toISOString(),
      totals: { success, failed, other, all: logs.length },
      series,
    },
  };
}