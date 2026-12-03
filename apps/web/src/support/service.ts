import {
  normalizeReceiptFields,
  normalizeSupportAmountRial,
  normalizeSupportPaidAt,
  normalizeSupporterIdentity,
  parseSupportPaymentSettings,
} from '@directora/core';
import { getPrisma } from '@directora/db';
import { clientIp } from '../auth/http';
import { loadSession } from '../auth/service';
import { rateLimitExceeded } from '../http/redis-rate';
import { saveSupportReceiptImage } from './receipt-upload';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export async function loadPublicSupportPage() {
  const client = db();
  if (!client) return null;
  const setting = await client.systemSetting.findUnique({ where: { key: 'payment.support' } });
  const parsed = parseSupportPaymentSettings(setting?.valueJson);
  if (parsed.enabled === false) {
    return { enabled: false as const };
  }
  return {
    enabled: true as const,
    settings: {
      cardNumber: parsed.cardNumber ?? '',
      accountHolderName: parsed.accountHolderName ?? '',
      suggestedAmountsRial: parsed.suggestedAmountsRial ?? ['500000', '1000000', '3000000'],
      customAmountEnabled: parsed.customAmountEnabled ?? true,
      minAmountRial: parsed.minAmountRial ?? '100000',
      maxAmountRial: parsed.maxAmountRial ?? '50000000',
      pageTitle: parsed.pageTitle ?? 'حمایت از توسعهٔ دایرکتورا',
      pageIntro:
        parsed.pageIntro ??
        'پرداخت فقط کارت‌به‌کارت است؛ درگاه آنلاین در این صفحه وجود ندارد.',
    },
  };
}

export async function submitSupportContribution(request: Request, token: string | null) {
  const page = await loadPublicSupportPage();
  if (!page?.enabled) {
    return { ok: false as const, status: 404, error: 'صفحهٔ حمایت فعال نیست' };
  }
  const ip = clientIp(request);
  if (await rateLimitExceeded(`support:submit:ip:${ip}`, ip === 'local' ? 30 : 8, 3600)) {
    return { ok: false as const, status: 429, error: 'تعداد ثبت بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید' };
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return { ok: false as const, status: 400, error: 'درخواست نامعتبر است' };
  }

  const amount = normalizeSupportAmountRial(form.get('amountRial'), page.settings);
  if (!amount.ok) return { ok: false as const, status: 400, error: amount.error };

  const fields = normalizeReceiptFields({
    referenceCode: form.get('referenceCode'),
    payerCardLast4: form.get('payerCardLast4'),
    note: form.get('note'),
  });
  if (!fields.ok) return { ok: false as const, status: 400, error: fields.error };
  if (!fields.value.payerCardLast4) {
    return { ok: false as const, status: 400, error: 'چهار رقم آخر کارت لازم است' };
  }

  const paidAt = normalizeSupportPaidAt(form.get('paidAt'));
  if (!paidAt.ok) return { ok: false as const, status: 400, error: paidAt.error };

  const identity = normalizeSupporterIdentity({
    displayName: form.get('displayName'),
    anonymous: form.get('anonymous'),
  });
  if (!identity.ok) return { ok: false as const, status: 400, error: identity.error };

  const imageField = form.get('receiptImage');
  if (!(imageField instanceof File)) {
    return { ok: false as const, status: 400, error: 'تصویر رسید لازم است' };
  }
  const savedImage = await saveSupportReceiptImage(imageField);
  if (!savedImage.ok) return { ok: false as const, status: 400, error: savedImage.error };

  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'ثبت ممکن نشد' };

  let submittedByUserId: string | undefined;
  let workspaceId: string | undefined;
  if (token) {
    const session = await loadSession(token);
    if (session) {
      submittedByUserId = session.user.id;
      workspaceId = session.activeWorkspaceId ?? undefined;
    }
  }

  const receipt = await client.paymentReceipt.create({
    data: {
      kind: 'SUPPORT',
      method: 'CARD_TO_CARD',
      amountRial: amount.amountRial,
      referenceCode: fields.value.referenceCode,
      payerCardLast4: fields.value.payerCardLast4,
      ...(fields.value.note ? { note: fields.value.note } : {}),
      paidAt: paidAt.paidAt,
      supporterDisplayName: identity.supporterDisplayName,
      supporterAnonymous: identity.supporterAnonymous,
      receiptImageUrl: savedImage.value.storageKey,
      status: 'PENDING',
      ...(submittedByUserId ? { submittedByUserId } : {}),
      ...(workspaceId ? { workspaceId } : {}),
    },
  });

  try {
    const { amountTomanFromRial } = await import('../messaging/sms-vars');
    const { notifySms } = await import('../messaging/sms-notify');
    const amount = amountTomanFromRial(receipt.amountRial);
    if (submittedByUserId) {
      await notifySms({
        eventKey: 'support.receipt_submitted',
        userId: submittedByUserId,
        vars: { amount, ref: receipt.referenceCode },
        dedupeKey: `support.receipt_submitted:${receipt.id}`,
      });
    }
    await notifySms({
      eventKey: 'admin.receipt_pending',
      superAdmins: true,
      vars: { amount, workspace: 'حمایت مالی' },
      dedupeKey: `admin.receipt_pending:support:${receipt.id}`,
    });
    const { resolvePublicAppUrl } = await import('../config/app-url');
    const { notifyEmail } = await import('../notifications/notify-email');
    const appUrl = resolvePublicAppUrl();
    if (submittedByUserId) {
      await notifyEmail({
        eventKey: 'support.receipt_submitted',
        userId: submittedByUserId,
        vars: { amountToman: amount, referenceCode: receipt.referenceCode },
        dedupeKey: `support.receipt_submitted:email:${receipt.id}`,
      });
    }
    await notifyEmail({
      eventKey: 'admin.receipt_pending',
      superAdmins: true,
      vars: {
        workspaceName: 'حمایت مالی',
        amountToman: amount,
        actionUrl: `${appUrl}/admin/receipts`,
      },
      dedupeKey: `admin.receipt_pending:email:support:${receipt.id}`,
    });
  } catch {
    /* sms must not break submit */
  }

  return {
    ok: true as const,
    data: { id: receipt.id },
  };
}