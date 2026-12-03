import {
  currentJalaliYearMonthTehran,
  jalaliDayKeyTehran,
  jalaliMonthRangeTehran,
  lastTehranJalaliDays,
  previousJalaliMonthTehran,
} from '@directora/core';
import { getPrisma } from '@directora/db';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function saleAt(receipt: { reviewedAt: Date | null; paidAt: Date | null; createdAt: Date }) {
  return receipt.reviewedAt ?? receipt.paidAt ?? receipt.createdAt;
}

export type AdminSalesDailyRow = {
  label: string;
  count: number;
  amountRial: string;
};

export type AdminSalesByPlanRow = {
  planId: string;
  planName: string;
  planCode: string;
  count: number;
  amountRial: string;
};

export async function adminSalesDashboard() {
  const client = db();
  if (!client) return null;

  const subscriptionSale = { kind: 'SUBSCRIPTION' as const, status: 'APPROVED' as const };
  const subscriptionPending = { kind: 'SUBSCRIPTION' as const, status: 'PENDING' as const };
  const supportApproved = { kind: 'SUPPORT' as const, status: 'APPROVED' as const };

  const { year, month } = currentJalaliYearMonthTehran();
  const prev = previousJalaliMonthTehran(year, month);
  const currentMonth = jalaliMonthRangeTehran(year, month);
  const previousMonth = jalaliMonthRangeTehran(prev.year, prev.month);

  const days = lastTehranJalaliDays(30);
  const since = days[0]?.start ?? new Date(Date.now() - 30 * 86_400_000);

  const [
    salesTotal,
    salesMonth,
    salesPrevMonth,
    pendingSub,
    supportTotal,
    trialSubs,
    pastDueSubs,
    recentSales,
    byPlan,
    plans,
  ] = await Promise.all([
    client.paymentReceipt.aggregate({
      where: subscriptionSale,
      _count: true,
      _sum: { amountRial: true },
    }),
    client.paymentReceipt.aggregate({
      where: {
        ...subscriptionSale,
        reviewedAt: { gte: currentMonth.start, lt: currentMonth.nextMonthStart },
      },
      _count: true,
      _sum: { amountRial: true },
    }),
    client.paymentReceipt.aggregate({
      where: {
        ...subscriptionSale,
        reviewedAt: { gte: previousMonth.start, lt: previousMonth.nextMonthStart },
      },
      _count: true,
      _sum: { amountRial: true },
    }),
    client.paymentReceipt.aggregate({
      where: subscriptionPending,
      _count: true,
      _sum: { amountRial: true },
    }),
    client.paymentReceipt.aggregate({
      where: supportApproved,
      _count: true,
      _sum: { amountRial: true },
    }),
    client.subscription.count({ where: { status: 'TRIAL' } }),
    client.subscription.count({ where: { status: 'PAST_DUE' } }),
    client.paymentReceipt.findMany({
      where: { ...subscriptionSale, reviewedAt: { gte: since } },
      select: {
        reviewedAt: true,
        paidAt: true,
        createdAt: true,
        amountRial: true,
        planId: true,
      },
    }),
    client.paymentReceipt.groupBy({
      by: ['planId'],
      where: subscriptionSale,
      _count: true,
      _sum: { amountRial: true },
    }),
    client.plan.findMany({ select: { id: true, nameFa: true, code: true } }),
  ]);

  const perDay = new Map<string, { count: number; amount: bigint }>(
    days.map((d) => [d.key, { count: 0, amount: 0n }]),
  );
  for (const row of recentSales) {
    const at = saleAt(row);
    const key = jalaliDayKeyTehran(at);
    if (!perDay.has(key)) continue;
    const bucket = perDay.get(key)!;
    bucket.count += 1;
    bucket.amount += row.amountRial;
  }

  const daily: AdminSalesDailyRow[] = days.map((d) => {
    const bucket = perDay.get(d.key) ?? { count: 0, amount: 0n };
    return { label: d.label, count: bucket.count, amountRial: bucket.amount.toString() };
  });

  const planById = new Map(plans.map((p) => [p.id, p]));
  const salesByPlan: AdminSalesByPlanRow[] = byPlan
    .filter((row) => row.planId)
    .map((row) => {
      const plan = planById.get(row.planId!);
      return {
        planId: row.planId!,
        planName: plan?.nameFa ?? 'پلن حذف‌شده',
        planCode: plan?.code ?? '—',
        count: row._count,
        amountRial: (row._sum.amountRial ?? 0n).toString(),
      };
    })
    .sort((a, b) => Number(BigInt(b.amountRial) - BigInt(a.amountRial)));

  return {
    subscriptionSalesCount: salesTotal._count,
    subscriptionSalesTotalRial: (salesTotal._sum.amountRial ?? 0n).toString(),
    subscriptionSalesCurrentMonthCount: salesMonth._count,
    subscriptionSalesCurrentMonthRial: (salesMonth._sum.amountRial ?? 0n).toString(),
    subscriptionSalesPreviousMonthCount: salesPrevMonth._count,
    subscriptionSalesPreviousMonthRial: (salesPrevMonth._sum.amountRial ?? 0n).toString(),
    pendingSubscriptionReceipts: pendingSub._count,
    pendingSubscriptionAmountRial: (pendingSub._sum.amountRial ?? 0n).toString(),
    supportApprovedCount: supportTotal._count,
    supportApprovedAmountRial: (supportTotal._sum.amountRial ?? 0n).toString(),
    trialSubscriptions: trialSubs,
    pastDueSubscriptions: pastDueSubs,
    salesDaily: daily,
    salesByPlan,
  };
}