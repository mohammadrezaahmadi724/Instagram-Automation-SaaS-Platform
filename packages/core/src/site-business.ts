import { normalizeDigits, toPersianDigits } from './format/digits.js';

export type SiteBusinessInfo = {
  tradeName?: string;
  legalName?: string;
  postalAddress?: string;
  postalCode?: string;
  landline?: string;
  supportMobile?: string;
  email?: string;
  supportHours?: string;
  instagramUrl?: string;
  telegramUrl?: string;
};

export const DEFAULT_SITE_BUSINESS: SiteBusinessInfo = {
  tradeName: 'دایرکتورا',
  email: 'info@directora.ir',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function digitsOnly(value: string): string {
  return normalizeDigits(value).replace(/\D/g, '');
}

/** تلفن ثابت ایران — با ۰ شروع شود و ۱۱ رقم باشد (۰۲۱…). */
export function isIranLandline(value: string): boolean {
  const d = digitsOnly(value);
  if (d.length !== 11 || !d.startsWith('0')) return false;
  return /^0[1-9]\d{9}$/.test(d);
}

/** موبایل ایران — ۰۹ و ۱۱ رقم. */
export function isIranMobile(value: string): boolean {
  const d = digitsOnly(value);
  return d.length === 11 && /^09\d{9}$/.test(d);
}

export function isIranPostalCode(value: string): boolean {
  const d = digitsOnly(value);
  return d.length === 10 && /^\d{10}$/.test(d);
}

export function formatIranPhoneDisplay(value: string): string {
  const d = digitsOnly(value);
  if (!d) return '';
  if (d.startsWith('09') && d.length === 11) {
    return toPersianDigits(`${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`);
  }
  if (d.length === 11) {
    return toPersianDigits(`${d.slice(0, 3)} ${d.slice(3, 7)} ${d.slice(7)}`);
  }
  return toPersianDigits(value.trim());
}

export function parseSiteBusinessInfo(
  input: unknown,
  options: { partial?: boolean } = {},
): { ok: true; data: SiteBusinessInfo } | { ok: false; error: string } {
  const partial = options.partial === true;
  const record = input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>) : null;
  if (!record && !partial) return { ok: false, error: 'اطلاعات کسب‌وکار نامعتبر است' };
  const raw = record ?? {};
  const str = (key: string) => (typeof raw[key] === 'string' ? (raw[key] as string).trim() : '');
  const data: SiteBusinessInfo = {};
  const tradeName = str('tradeName') || DEFAULT_SITE_BUSINESS.tradeName;
  if (tradeName) data.tradeName = tradeName;
  const legalName = str('legalName');
  if (legalName) data.legalName = legalName;
  const postalAddress = str('postalAddress');
  if (postalAddress) data.postalAddress = postalAddress;
  const postalCode = str('postalCode');
  if (postalCode) data.postalCode = postalCode;
  const landline = str('landline');
  if (landline) data.landline = landline;
  const supportMobile = str('supportMobile');
  if (supportMobile) data.supportMobile = supportMobile;
  const email = str('email') || DEFAULT_SITE_BUSINESS.email;
  if (email) data.email = email;
  const supportHours = str('supportHours');
  if (supportHours) data.supportHours = supportHours;
  const instagramUrl = str('instagramUrl');
  if (instagramUrl) data.instagramUrl = instagramUrl;
  const telegramUrl = str('telegramUrl');
  if (telegramUrl) data.telegramUrl = telegramUrl;
  if (data.email && !EMAIL_RE.test(data.email)) {
    return { ok: false, error: 'ایمیل معتبر نیست' };
  }
  if (data.landline && !isIranLandline(data.landline)) {
    return { ok: false, error: 'تلفن ثابت با فرمت ایرانی (مثلاً ۰۲۱…) وارد کنید' };
  }
  if (data.supportMobile && !isIranMobile(data.supportMobile)) {
    return { ok: false, error: 'موبایل پشتیبانی باید ۱۱ رقم و با ۰۹ شروع شود' };
  }
  if (data.postalCode && !isIranPostalCode(data.postalCode)) {
    return { ok: false, error: 'کد پستی باید ۱۰ رقم باشد' };
  }
  if (!partial && !data.tradeName?.trim()) {
    return { ok: false, error: 'نام تجاری لازم است' };
  }
  return { ok: true, data };
}

export function displayBusinessField(value: string | undefined, asPersianDigits = false): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (asPersianDigits && /\d/.test(trimmed)) return toPersianDigits(trimmed);
  return trimmed;
}