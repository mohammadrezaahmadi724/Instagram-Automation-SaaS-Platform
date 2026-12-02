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