import { parseJalaliNumeric } from './format/date.js';

export type SupportPaymentSettings = {
  enabled?: boolean;
  cardNumber?: string;
  accountHolderName?: string;
  suggestedAmountsRial?: string[];
  customAmountEnabled?: boolean;
  minAmountRial?: string;
  maxAmountRial?: string;
  pageTitle?: string;
  pageIntro?: string;
};

export function parseSupportPaymentSettings(value: unknown): SupportPaymentSettings {
  if (!value || typeof value !== 'object') return {};
  const row = value as Record<string, unknown>;
  const suggested =
    Array.isArray(row.suggestedAmountsRial) && row.suggestedAmountsRial.every((v) => typeof v === 'string')
      ? row.suggestedAmountsRial
      : undefined;
  const out: SupportPaymentSettings = {};
  if (row.enabled === true) out.enabled = true;
  if (typeof row.cardNumber === 'string') out.cardNumber = row.cardNumber;
  if (typeof row.accountHolderName === 'string') out.accountHolderName = row.accountHolderName;
  if (suggested) out.suggestedAmountsRial = suggested;
  if (row.customAmountEnabled === true) out.customAmountEnabled = true;
  if (typeof row.minAmountRial === 'string') out.minAmountRial = row.minAmountRial;
  if (typeof row.maxAmountRial === 'string') out.maxAmountRial = row.maxAmountRial;
  if (typeof row.pageTitle === 'string') out.pageTitle = row.pageTitle;
  if (typeof row.pageIntro === 'string') out.pageIntro = row.pageIntro;
  return out;
}

export function normalizeSupportAmountRial(
  input: unknown,
  settings: SupportPaymentSettings,
): { ok: true; amountRial: bigint } | { ok: false; error: string } {
  const raw = typeof input === 'string' ? input.trim() : typeof input === 'number' ? String(input) : '';
  if (!/^\d+$/.test(raw)) return { ok: false, error: 'مبلغ معتبر نیست' };
  const amountRial = BigInt(raw);
  if (amountRial <= 0n) return { ok: false, error: 'مبلغ باید بیشتر از صفر باشد' };

  const suggested = (settings.suggestedAmountsRial ?? [])
    .map((v) => v.trim())
    .filter((v) => /^\d+$/.test(v))
    .map((v) => BigInt(v));

  const inSuggested = suggested.some((v) => v === amountRial);
  if (inSuggested) return { ok: true, amountRial };

  if (!settings.customAmountEnabled) {
    return { ok: false, error: 'یکی از مبالغ پیشنهادی را انتخاب کنید' };
  }

  const min = settings.minAmountRial && /^\d+$/.test(settings.minAmountRial) ? BigInt(settings.minAmountRial) : 100_000n;
  const max =
    settings.maxAmountRial && /^\d+$/.test(settings.maxAmountRial)
      ? BigInt(settings.maxAmountRial)
      : 500_000_000n;
  if (amountRial < min || amountRial > max) {
    return { ok: false, error: 'مبلغ خارج از محدودهٔ مجاز است' };
  }
  return { ok: true, amountRial };
}

export function normalizeSupportPaidAt(
  input: unknown,
): { ok: true; paidAt: Date } | { ok: false; error: string } {
  if (typeof input !== 'string' || !input.trim()) {
    return { ok: false, error: 'تاریخ پرداخت لازم است' };
  }
  const jalali = parseJalaliNumeric(input.trim());
  const paidAt = jalali ?? new Date(input);
  if (Number.isNaN(paidAt.getTime())) return { ok: false, error: 'تاریخ پرداخت معتبر نیست' };
  const now = new Date();
  if (paidAt.getTime() > now.getTime() + 86_400_000) {
    return { ok: false, error: 'تاریخ پرداخت نمی‌تواند در آینده باشد' };
  }
  const oldest = now.getTime() - 366 * 86_400_000;
  if (paidAt.getTime() < oldest) return { ok: false, error: 'تاریخ پرداخت خیلی قدیمی است' };
  return { ok: true, paidAt };
}

export function normalizeSupporterIdentity(input: {
  displayName?: unknown;
  anonymous?: unknown;
}): { ok: true; supporterDisplayName: string | null; supporterAnonymous: boolean } | { ok: false; error: string } {
  const supporterAnonymous = input.anonymous === true || input.anonymous === 'true' || input.anonymous === '1';
  if (supporterAnonymous) {
    return { ok: true, supporterDisplayName: null, supporterAnonymous: true };
  }
  const name = typeof input.displayName === 'string' ? input.displayName.trim() : '';
  if (name.length > 80) return { ok: false, error: 'نام نمایشی حداکثر ۸۰ نویسه است' };
  return { ok: true, supporterDisplayName: name || null, supporterAnonymous: false };
}