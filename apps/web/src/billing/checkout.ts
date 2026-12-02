import { checkoutAmountRial, prorateCreditRial } from '@directora/core';
import { getPrisma } from '@directora/db';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('database is unavailable');
  return getPrisma(url);
}

export async function resolvePromoCode(code: string) {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { ok: false as const, error: 'کد خالی است' };
  const row = await db().billingPromoCode.findUnique({ where: { code: normalized } });
  if (!row || !row.isActive) return { ok: false as const, error: 'کد تخفیف معتبر نیست' };
  if (row.expiresAt && row.expiresAt.getTime() < Date.now()) {
    return { ok: false as const, error: 'کد تخفیف منقضی شده است' };
  }
  if (row.maxRedemptions !== null && row.redemptionCount >= row.maxRedemptions) {
    return { ok: false as const, error: 'ظرفیت استفاده از این کد تمام شده است' };
  }
  return { ok: true as const, data: { code: row.code, percentOff: row.percentOff, id: row.id } };
}

export async function quoteCheckout(workspaceId: string, planId: string, promoCode?: string) {
  const client = db();
  const plan = await client.plan.findUnique({ where: { id: planId } });
  if (!plan || !plan.isActive || plan.priceRial <= 0n) {
    return { ok: false as const, error: 'پلن قابل خرید نیست' };
  }
  const subscription = await client.subscription.findFirst({
    where: { workspaceId, status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] } },
    orderBy: { endsAt: 'desc' },
    include: { plan: true },
  });
  let prorate = 0n;
  if (
    subscription &&
    subscription.planId !== planId &&
    subscription.status !== 'TRIAL' &&
    subscription.plan.priceRial > 0n
  ) {
    prorate = prorateCreditRial({
      planPriceRial: subscription.plan.priceRial,
      durationDays: subscription.plan.durationDays,
      endsAt: subscription.endsAt,
    });
  }
  let percentOff = 0;
  let appliedPromo: string | undefined;
  if (promoCode?.trim()) {
    const promo = await resolvePromoCode(promoCode);
    if (!promo.ok) return promo;
    percentOff = promo.data.percentOff;
    appliedPromo = promo.data.code;
  }
  const amountRial = checkoutAmountRial({
    planPriceRial: plan.priceRial,
    prorateCreditRial: prorate,
    percentOff,
  });
  return {
    ok: true as const,
    data: {
      planId: plan.id,
      listPriceRial: plan.priceRial.toString(),
      prorateCreditRial: prorate.toString(),
      percentOff,
      promoCode: appliedPromo ?? null,
      amountRial: amountRial.toString(),
    },
  };
}

export async function incrementPromoRedemption(code: string) {
  const normalized = code.trim().toUpperCase();
  await db().billingPromoCode.update({
    where: { code: normalized },
    data: { redemptionCount: { increment: 1 } },
  });
}