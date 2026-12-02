export const USER_ACQUISITION_CHANNELS = [
  'INSTAGRAM',
  'TELEGRAM',
  'OFFICE_PHONE',
  'WEBSITE',
  'OTHER',
] as const;

export type UserAcquisitionChannel = (typeof USER_ACQUISITION_CHANNELS)[number];

export const SUPPORT_CONTACT_CHANNELS = [
  'PHONE',
  'TELEGRAM',
  'INSTAGRAM',
  'EMAIL',
  'IN_APP',
  'OTHER',
] as const;

export type SupportContactChannel = (typeof SUPPORT_CONTACT_CHANNELS)[number];

export type AdminUserSubscriptionFilter = 'ALL' | 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'NONE';

export function parseAdminUserSubscriptionFilter(raw: string | null): AdminUserSubscriptionFilter {
  if (raw === 'ACTIVE' || raw === 'TRIAL' || raw === 'EXPIRED' || raw === 'NONE') return raw;
  return 'ALL';
}

export function parseAcquisitionChannel(raw: unknown): UserAcquisitionChannel | null {
  if (typeof raw !== 'string') return null;
  return (USER_ACQUISITION_CHANNELS as readonly string[]).includes(raw)
    ? (raw as UserAcquisitionChannel)
    : null;
}

export function parseSupportContactChannel(raw: unknown): SupportContactChannel | null {
  if (typeof raw !== 'string') return null;
  return (SUPPORT_CONTACT_CHANNELS as readonly string[]).includes(raw)
    ? (raw as SupportContactChannel)
    : null;
}

export function acquisitionChannelLabelFa(channel: UserAcquisitionChannel | null | undefined) {
  switch (channel) {
    case 'INSTAGRAM':
      return 'اینستاگرام';
    case 'TELEGRAM':
      return 'تلگرام';
    case 'OFFICE_PHONE':
      return 'تلفن دفتر';
    case 'WEBSITE':
      return 'سایت';
    case 'OTHER':
      return 'سایر';
    default:
      return '—';
  }
}

export function supportContactChannelLabelFa(channel: SupportContactChannel | null | undefined) {
  switch (channel) {
    case 'PHONE':
      return 'تلفن';
    case 'TELEGRAM':
      return 'تلگرام';
    case 'INSTAGRAM':
      return 'اینستاگرام';
    case 'EMAIL':
      return 'ایمیل';
    case 'IN_APP':
      return 'داخل برنامه';
    case 'OTHER':
      return 'سایر';
    default:
      return '—';
  }
}

export function subscriptionStatusLabelFa(status: string | null | undefined) {
  switch (status) {
    case 'ACTIVE':
      return 'فعال';
    case 'TRIAL':
      return 'آزمایشی';
    case 'EXPIRED':
      return 'منقضی';
    case 'CANCELED':
      return 'لغوشده';
    case 'PAST_DUE':
      return 'معوق';
    default:
      return status?.trim() ? status : '—';
  }
}

export function paymentReceiptKindLabelFa(kind: string | null | undefined) {
  switch (kind) {
    case 'SUPPORT':
      return 'حمایت';
    case 'SUBSCRIPTION':
      return 'اشتراک';
    default:
      return kind?.trim() ? kind : '—';
  }
}

export function paymentReceiptStatusLabelFa(status: string | null | undefined) {
  switch (status) {
    case 'PENDING':
      return 'در انتظار';
    case 'APPROVED':
      return 'تأییدشده';
    case 'REJECTED':
      return 'ردشده';
    default:
      return status?.trim() ? status : '—';
  }
}

export function instagramAccountStatusLabelFa(status: string | null | undefined) {
  switch (status) {
    case 'CONNECTED':
      return 'متصل';
    case 'DISCONNECTED':
      return 'قطع';
    case 'ERROR':
      return 'خطا';
    default:
      return status?.trim() ? status : '—';
  }
}

export function adminUserSubscriptionFilterLabelFa(filter: AdminUserSubscriptionFilter) {
  switch (filter) {
    case 'ALL':
      return 'همه';
    case 'ACTIVE':
      return 'فعال';
    case 'TRIAL':
      return 'آزمایشی';
    case 'EXPIRED':
      return 'منقضی';
    case 'NONE':
      return 'بدون اشتراک';
    default:
      return filter;
  }
}