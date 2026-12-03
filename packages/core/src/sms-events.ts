export type SmsEventAudience =
  | 'USER'
  | 'WORKSPACE_OWNER'
  | 'WORKSPACE_ADMINS'
  | 'SUPER_ADMIN'
  | 'PREVIOUS_PHONE';

export type SmsEventCategory = 'OTP' | 'SECURITY' | 'SERVICE' | 'ADMIN';

export type SmsEventVarDef = {
  name: string;
  maxLen: number;
};

export type SmsEventDef = {
  key: string;
  audience: SmsEventAudience;
  category: SmsEventCategory;
  vars: SmsEventVarDef[];
  wired: boolean;
  unwiredLabel?: string;
  defaultEnabled: boolean;
  sampleText: string;
  smsAlwaysOn?: boolean;
};

/** Service-pattern sample texts use `{var}` (IPPanel); admin UI shows `#var#` for SMS.ir. */
export const smsEvents: SmsEventDef[] = [
  {
    key: 'auth.otp',
    audience: 'USER',
    category: 'OTP',
    vars: [{ name: 'code', maxLen: 6 }],
    wired: true,
    defaultEnabled: true,
    smsAlwaysOn: true,
    sampleText: 'دایرکتورا: کد ورود {code}؛ اعتبار ۲ دقیقه؛ به کسی ندهید. directora.ir',
  },
  {
    key: 'billing.receipt_submitted',
    audience: 'USER',
    category: 'SERVICE',
    vars: [
      { name: 'amount', maxLen: 25 },
      { name: 'ref', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText:
      'دایرکتورا: فیش {amount} تومان با پیگیری {ref} ثبت شد؛ پس از تأیید اطلاع می‌دهیم. directora.ir',
  },
  {
    key: 'admin.receipt_pending',
    audience: 'SUPER_ADMIN',
    category: 'ADMIN',
    vars: [
      { name: 'amount', maxLen: 25 },
      { name: 'workspace', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: فیش جدید {amount} تومان از {workspace}؛ بررسی در پنل مدیر. directora.ir',
  },
  {
    key: 'billing.receipt_approved',
    audience: 'USER',
    category: 'SERVICE',
    vars: [
      { name: 'plan', maxLen: 25 },
      { name: 'date', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: فیش تأیید شد؛ پلن {plan} تا {date} فعال است. directora.ir',
  },
  {
    key: 'billing.receipt_rejected',
    audience: 'USER',
    category: 'SERVICE',
    vars: [{ name: 'ref', maxLen: 25 }],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: فیش با پیگیری {ref} رد شد؛ جزئیات در پنل. directora.ir',
  },
  {
    key: 'subscription.expiring',
    audience: 'WORKSPACE_OWNER',
    category: 'SERVICE',
    vars: [
      { name: 'plan', maxLen: 25 },
      { name: 'days', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: اشتراک {plan} تا {days} روز دیگر تمام می‌شود؛ تمدید در پنل. directora.ir',
  },
  {
    key: 'instagram.disconnected',
    audience: 'WORKSPACE_ADMINS',
    category: 'SERVICE',
    vars: [{ name: 'account', maxLen: 25 }],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: اتصال اینستاگرام @{account} قطع شد؛ دوباره وصل کنید. directora.ir',
  },
  {
    key: 'subscription.expired',
    audience: 'WORKSPACE_OWNER',
    category: 'SERVICE',
    vars: [
      { name: 'plan', maxLen: 25 },
      { name: 'date', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: اشتراک {plan} در {date} پایان یافت؛ برای ادامه تمدید کنید. directora.ir',
  },
  {
    key: 'security.password_changed',
    audience: 'USER',
    category: 'SECURITY',
    vars: [
      { name: 'date', maxLen: 25 },
      { name: 'time', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: رمز عبور در {date} ساعت {time} تغییر کرد. directora.ir',
  },
  {
    key: 'security.admin_login',
    audience: 'USER',
    category: 'SECURITY',
    vars: [
      { name: 'date', maxLen: 25 },
      { name: 'time', maxLen: 25 },
      { name: 'ip', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: ورود مدیر در {date} ساعت {time} از IP {ip}. directora.ir',
  },
  {
    key: 'account.suspended',
    audience: 'USER',
    category: 'SECURITY',
    vars: [{ name: 'date', maxLen: 25 }],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: حساب شما در {date} تعلیق شد؛ با پشتیبانی تماس بگیرید. directora.ir',
  },
  {
    key: 'account.reactivated',
    audience: 'USER',
    category: 'SECURITY',
    vars: [{ name: 'date', maxLen: 25 }],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: حساب شما در {date} دوباره فعال شد. directora.ir',
  },
  {
    key: 'admin.sms_low_balance',
    audience: 'SUPER_ADMIN',
    category: 'ADMIN',
    vars: [
      { name: 'provider', maxLen: 25 },
      { name: 'amount', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: اعتبار {provider} به {amount} رسید؛ شارژ کنید. directora.ir',
  },
  {
    key: 'contact.form_submitted',
    audience: 'SUPER_ADMIN',
    category: 'ADMIN',
    vars: [
      { name: 'date', maxLen: 25 },
      { name: 'time', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: پیام تماس جدید در {date} ساعت {time}؛ پنل مدیر. directora.ir',
  },
  {
    key: 'usage.quota_warning',
    audience: 'WORKSPACE_OWNER',
    category: 'SERVICE',
    vars: [
      { name: 'percent', maxLen: 25 },
      { name: 'plan', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: {percent}٪ سهمیه پاسخ خودکار پلن {plan} مصرف شد. directora.ir',
  },
  {
    key: 'usage.quota_reached',
    audience: 'WORKSPACE_OWNER',
    category: 'SERVICE',
    vars: [{ name: 'plan', maxLen: 25 }],
    wired: true,
    defaultEnabled: true,
    sampleText:
      'دایرکتورا: سهمیه پاسخ خودکار ماهانه پلن {plan} تمام شد و پاسخ خودکار تا سهمیه جدید متوقف است. directora.ir',
  },
  {
    key: 'support.receipt_submitted',
    audience: 'USER',
    category: 'SERVICE',
    vars: [
      { name: 'amount', maxLen: 25 },
      { name: 'ref', maxLen: 25 },
    ],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: رسید حمایت {amount} تومان با پیگیری {ref} ثبت شد. directora.ir',
  },
  {
    key: 'support.receipt_approved',
    audience: 'USER',
    category: 'SERVICE',
    vars: [{ name: 'amount', maxLen: 25 }],
    wired: true,
    defaultEnabled: true,
    sampleText: 'دایرکتورا: رسید حمایت {amount} تومان تأیید شد؛ سپاس. directora.ir',
  },
  {
    key: 'workspace.member_added',
    audience: 'USER',
    category: 'SERVICE',
    vars: [
      { name: 'workspace', maxLen: 25 },
      { name: 'role', maxLen: 25 },
    ],
    wired: false,
    unwiredLabel: 'قابلیت هنوز در کد نیست',
    defaultEnabled: false,
    sampleText: 'دایرکتورا: به {workspace} با نقش {role} اضافه شدید. directora.ir',
  },
  {
    key: 'security.phone_changed',
    audience: 'PREVIOUS_PHONE',
    category: 'SECURITY',
    vars: [
      { name: 'date', maxLen: 25 },
      { name: 'last4', maxLen: 25 },
    ],
    wired: false,
    unwiredLabel: 'قابلیت هنوز در کد نیست',
    defaultEnabled: false,
    sampleText: 'دایرکتورا: شماره موبایل در {date} تغییر کرد؛ {last4} آخر بود. directora.ir',
  },
];

export function smsEventByKey(key: string) {
  return smsEvents.find((item) => item.key === key) ?? null;
}

export function smsCategoryExemptFromOptOut(category: SmsEventCategory) {
  return category === 'OTP' || category === 'SECURITY' || category === 'ADMIN';
}

export function sampleTextForSmsIr(sampleText: string) {
  return sampleText.replace(/\{(\w+)\}/g, '#$1#');
}

const ROLE_LABELS: Record<string, string> = {
  OWNER: 'مالک',
  ADMIN: 'مدیر',
  AGENT: 'کارشناس',
  VIEWER: 'بیننده',
};

export function membershipRoleLabelFa(role: string) {
  return ROLE_LABELS[role] ?? role;
}

export function utcMonthPeriodKey(date = new Date()) {
  const monthStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  return monthStart.toISOString().slice(0, 10);
}

export type NotifySmsInput = {
  eventKey: string;
  userId?: string;
  workspaceId?: string;
  superAdmins?: boolean;
  phoneE164?: string;
  vars?: Record<string, string>;
  dedupeKey?: string;
};