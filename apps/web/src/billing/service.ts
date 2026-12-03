import { cardToCardGateway, normalizeReceiptFields, pendingReceiptLimitError } from '@directora/core';
import { getPrisma } from '@directora/db';
import { requireRole } from '../auth/service';
import { incrementPromoRedemption, quoteCheckout } from './checkout';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

function jsonValue(value: unknown) {
  return value && typeof value === 'object' ? value : {};
}

export async function billingOverview(token: string) {
  const profile = await requireRole(token, 'VIEWER');
  if (!profile.ok) return profile;
  const client = db();
  const workspaceId = profile.data.workspace?.id;
  if (!client || !workspaceId)
    return { ok: false as const, status: 500, error: 'داده در دسترس نیست' };
  const [subscription, plans, receipts, setting] = await Promise.all([
    client.subscription.findFirst({
      where: { workspaceId, status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] } },
      orderBy: { endsAt: 'desc' },
      include: { plan: true },
    }),
    client.plan.findMany({ where: { isActive: true }, orderBy: { priceRial: 'asc' } }),
    client.paymentReceipt.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      include: { plan: true },
      take: 20,
    }),
    client.systemSetting.findUnique({ where: { key: 'billing.card_to_card' } }),
  ]);
  const card = jsonValue(setting?.valueJson) as {
    cardNumber?: string;
    iban?: string;
    accountHolderName?: string;
  };
  return {
    ok: true as const,
    data: {
      role: profile.data.workspace?.role,
      subscription: subscription
        ? {
            status: subscription.status,
            startsAt: subscription.startsAt.toISOString(),
            endsAt: subscription.endsAt.toISOString(),
            plan: {
              id: subscription.plan.id,
              code: subscription.plan.code,
              nameFa: subscription.plan.nameFa,
              durationDays: subscription.plan.durationDays,
              minFollowers: subscription.plan.minFollowers,
              maxFollowers: subscription.plan.maxFollowers,
            },
            daysLeft: Math.max(
              0,
              Math.ceil((subscription.endsAt.getTime() - Date.now()) / 86_400_000),
            ),
          }
        : null,
      plans: plans.map((plan) => ({
        id: plan.id,
        code: plan.code,
        nameFa: plan.nameFa,
        priceRial: plan.priceRial.toString(),
        durationDays: plan.durationDays,
        maxInstagramAccounts: plan.maxInstagramAccounts,
        maxMonthlyExecutions: plan.maxMonthlyExecutions,
        minFollowers: plan.minFollowers,
        maxFollowers: plan.maxFollowers,
        featuresJson: plan.featuresJson,
      })),
      receipts: receipts.map((receipt) => ({
        id: receipt.id,
        planName: receipt.plan?.nameFa ?? '—',
        amountRial: receipt.amountRial.toString(),
        referenceCode: receipt.referenceCode,
        payerCardLast4: receipt.payerCardLast4,
        note: receipt.note,
        status: receipt.status,
        reviewNote: receipt.reviewNote,
        createdAt: receipt.createdAt.toISOString(),
      })),
      cardToCard: {
        cardNumber: card.cardNumber ?? '',
        iban: card.iban ?? '',
        accountHolderName: card.accountHolderName ?? '',
      },
    },
  };
}

export async function submitReceipt(token: string, body: unknown) {
  const profile = await requireRole(token, 'ADMIN');
  if (!profile.ok) return profile;
  const client = db();
  const workspaceId = profile.data.workspace?.id;
  if (!client || !workspaceId)
    return { ok: false as const, status: 500, error: 'داده در دسترس نیست' };
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const fields = normalizeReceiptFields({
    referenceCode: record.referenceCode,
    payerCardLast4: record.payerCardLast4,
    note: record.note,
  });
  if (!fields.ok) return { ok: false as const, status: 400, error: fields.error };
  if (typeof record.planId !== 'string')
    return { ok: false as const, status: 400, error: 'پلن معتبر نیست' };
  const planId = record.planId;
  const promoCode = typeof record.promoCode === 'string' ? record.promoCode : undefined;
  const quoted = await quoteCheckout(workspaceId, planId, promoCode);
  if (!quoted.ok) return { ok: false as const, status: 400, error: quoted.error };
  const plan = await client.plan.findUnique({ where: { id: planId } });
  if (!plan) return { ok: false as const, status: 400, error: 'پلن معتبر نیست' };
  const amountRial = BigInt(quoted.data.amountRial);
  if (amountRial < 0n) {
    return { ok: false as const, status: 400, error: 'مبلغ محاسبه‌شده نامعتبر است' };
  }
  const pending = await client.paymentReceipt.count({ where: { workspaceId, status: 'PENDING' } });
  const limited = pendingReceiptLimitError(pending);
  if (limited) return { ok: false as const, status: 409, error: limited };
  const draft = cardToCardGateway.prepare({
    workspaceId,
    planId: plan.id,
    amountRial,
    referenceCode: fields.value.referenceCode,
    ...(fields.value.payerCardLast4 ? { payerCardLast4: fields.value.payerCardLast4 } : {}),
    ...(fields.value.note ? { note: fields.value.note } : {}),
    submittedByUserId: profile.data.user.id,
  });
  const receipt = await client.paymentReceipt.create({
    data: {
      workspaceId: draft.workspaceId,
      planId: draft.planId,
      method: draft.method,
      amountRial: draft.amountRial,
      referenceCode: draft.referenceCode,
      ...(draft.payerCardLast4 ? { payerCardLast4: draft.payerCardLast4 } : {}),
      ...(draft.note ? { note: draft.note } : {}),
      status: draft.status,
      submittedByUserId: draft.submittedByUserId,
      ...(quoted.data.promoCode ? { promoCode: quoted.data.promoCode } : {}),
      prorateCreditRial: BigInt(quoted.data.prorateCreditRial),
    },
  });
  if (quoted.data.promoCode) await incrementPromoRedemption(quoted.data.promoCode);
  try {
    const { amountTomanFromRial } = await import('../messaging/sms-vars');
    const { notifySms } = await import('../messaging/sms-notify');
    const amount = amountTomanFromRial(receipt.amountRial);
    await notifySms({
      eventKey: 'billing.receipt_submitted',
      userId: profile.data.user.id,
      workspaceId,
      vars: { amount, ref: receipt.referenceCode },
      dedupeKey: `billing.receipt_submitted:${receipt.id}`,
    });
    await notifySms({
      eventKey: 'admin.receipt_pending',
      superAdmins: true,
      vars: { amount, workspace: profile.data.workspace?.name ?? '—' },
      dedupeKey: `admin.receipt_pending:${receipt.id}`,
    });
    const { resolvePublicAppUrl } = await import('../config/app-url');
    const { notifyEmail } = await import('../notifications/notify-email');
    const appUrl = resolvePublicAppUrl();
    const workspaceName = profile.data.workspace?.name ?? '—';
    await notifyEmail({
      eventKey: 'billing.receipt_submitted',
      userId: profile.data.user.id,
      workspaceId,
      vars: {
        workspaceName,
        amountToman: amount,
        referenceCode: receipt.referenceCode,
        actionUrl: `${appUrl}/app/billing`,
      },
      dedupeKey: `billing.receipt_submitted:email:${receipt.id}`,
    });
    await notifyEmail({
      eventKey: 'admin.receipt_pending',
      superAdmins: true,
      vars: {
        workspaceName,
        amountToman: amount,
        actionUrl: `${appUrl}/admin/receipts`,
      },
      dedupeKey: `admin.receipt_pending:email:${receipt.id}`,
    });
  } catch {
    /* sms must not break submit */
  }
  return {
    ok: true as const,
    data: { id: receipt.id, status: receipt.status, amountRial: receipt.amountRial.toString() },
  };
}
