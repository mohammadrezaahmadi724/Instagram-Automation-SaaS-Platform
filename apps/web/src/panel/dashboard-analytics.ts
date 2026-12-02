import { getPrisma } from '@directora/db';
import { periodTrend } from '@directora/core';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('database is unavailable');
  return getPrisma(url);
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function lastDays(count: number) {
  const days: string[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(cursor);
    d.setDate(cursor.getDate() - i);
    days.push(dayKey(d));
  }
  return days;
}

export async function workspaceDashboardAnalytics(workspaceId: string) {
  const client = db();
  const now = Date.now();
  const since30 = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const since60 = new Date(now - 60 * 24 * 60 * 60 * 1000);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    successLogs30,
    successLogsPrev30,
    ruleGroups,
    monthSuccessCount,
    subscription,
    followers,
  ] = await Promise.all([
    client.automationLog.findMany({
      where: { workspaceId, createdAt: { gte: since30 }, status: 'SUCCESS' },
      select: { createdAt: true },
    }),
    client.automationLog.findMany({
      where: {
        workspaceId,
        createdAt: { gte: since60, lt: since30 },
        status: 'SUCCESS',
      },
      select: { id: true },
    }),
    client.automationRule.groupBy({
      by: ['status'],
      where: { workspaceId },
      _count: true,
    }),
    client.automationLog.count({
      where: {
        workspaceId,
        createdAt: { gte: monthStart },
        status: 'SUCCESS',
      },
    }),
    client.subscription.findFirst({
      where: { workspaceId, status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] } },
      orderBy: { endsAt: 'desc' },
      include: { plan: true },
    }),
    client.instagramAccount.findMany({
      where: { workspaceId, status: { not: 'REVOKED' } },
      select: { followersCount: true, status: true, username: true },
    }),
  ]);

  const days = lastDays(30);
  const perDay = new Map(days.map((d) => [d, 0]));
  for (const row of successLogs30) {
    const key = dayKey(row.createdAt);
    if (perDay.has(key)) perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }
  const dailySuccess = days.map((date) => ({ date, count: perDay.get(date) ?? 0 }));
  const sparkline = dailySuccess.map((row) => row.count);

  const currentSuccess = successLogs30.length;
  const previousSuccess = successLogsPrev30.length;

  const rulesByStatus = ruleGroups.map((g) => ({
    status: g.status,
    count: g._count,
  }));

  const maxExecutions = subscription?.plan.maxMonthlyExecutions ?? null;
  const usagePercent =
    maxExecutions && maxExecutions > 0
      ? Math.min(100, Math.round((monthSuccessCount / maxExecutions) * 100))
      : null;

  const maxFollowers = subscription?.plan.maxFollowers ?? null;
  const followerBuckets = followers.map((account) => ({
    username: account.username,
    followers: account.followersCount ?? 0,
    withinPlan:
      maxFollowers == null || (account.followersCount ?? 0) <= maxFollowers,
  }));

  return {
    dailySuccess,
    sparkline,
    successTrend: periodTrend(currentSuccess, previousSuccess),
    rulesByStatus,
    monthSuccessCount,
    maxExecutions,
    usagePercent,
    followerBuckets,
    maxFollowers,
  };
}

export async function adminDashboardTrends() {
  const client = db();
  if (!client) return null;
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const since60 = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  const [users30, usersPrev30, receipts30, receiptsPrev30, signups] = await Promise.all([
    client.user.count({ where: { createdAt: { gte: since30 } } }),
    client.user.count({ where: { createdAt: { gte: since60, lt: since30 } } }),
    client.paymentReceipt.count({ where: { createdAt: { gte: since30 } } }),
    client.paymentReceipt.count({ where: { createdAt: { gte: since60, lt: since30 } } }),
    client.user.findMany({
      where: { createdAt: { gte: since30 } },
      select: { createdAt: true },
    }),
  ]);
  const days = lastDays(30);
  const perDay = new Map(days.map((d) => [d, 0]));
  for (const row of signups) {
    const key = dayKey(row.createdAt);
    if (perDay.has(key)) perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }
  return {
    usersTrend: periodTrend(users30, usersPrev30),
    receiptsTrend: periodTrend(receipts30, receiptsPrev30),
    signupSparkline: days.map((d) => perDay.get(d) ?? 0),
    signupDaily: days.map((date) => ({ date, count: perDay.get(date) ?? 0 })),
  };
}