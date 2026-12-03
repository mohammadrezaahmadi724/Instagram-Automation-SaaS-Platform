import { smsEvents } from './sms-events.js';

export type NotificationEventGroup =
  | 'security'
  | 'billing'
  | 'trial'
  | 'instagram'
  | 'automation'
  | 'marketing';

export type NotificationChannel = 'EMAIL' | 'SMS' | 'INAPP';

export type NotificationEventDef = {
  key: string;
  group: NotificationEventGroup;
  variant: 'user' | 'admin';
  mandatory: Partial<Record<NotificationChannel, boolean>>;
  defaultEnabled: Record<NotificationChannel, boolean>;
  allowedVars: string[];
};

const AUTH_EMAIL_EVENTS: NotificationEventDef[] = [
  {
    key: 'auth.verify_email',
    group: 'security',
    variant: 'user',
    mandatory: { EMAIL: true },
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: false },
    allowedVars: ['displayName', 'actionUrl'],
  },
  {
    key: 'auth.password_reset',
    group: 'security',
    variant: 'user',
    mandatory: { EMAIL: true },
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: false },
    allowedVars: ['displayName', 'actionUrl'],
  },
];

const SMS_TO_NOTIFICATION: Record<
  string,
  Pick<NotificationEventDef, 'group' | 'variant' | 'mandatory' | 'defaultEnabled' | 'allowedVars'>
> = {
  'billing.receipt_submitted': {
    group: 'billing',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: true },
    allowedVars: ['workspaceName', 'amountToman', 'referenceCode'],
  },
  'admin.receipt_pending': {
    group: 'billing',
    variant: 'admin',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['workspaceName', 'amountToman'],
  },
  'billing.receipt_approved': {
    group: 'billing',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: true },
    allowedVars: ['workspaceName', 'planName', 'endsAtFa', 'referenceCode'],
  },
  'billing.receipt_rejected': {
    group: 'billing',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: true },
    allowedVars: ['workspaceName', 'reviewNote', 'referenceCode'],
  },
  'subscription.expiring': {
    group: 'trial',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['planName', 'daysLeft'],
  },
  'instagram.disconnected': {
    group: 'instagram',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['accountName'],
  },
  'subscription.expired': {
    group: 'trial',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['planName', 'endsAtFa'],
  },
  'security.password_changed': {
    group: 'security',
    variant: 'user',
    mandatory: { EMAIL: true },
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['dateFa', 'timeFa'],
  },
  'security.admin_login': {
    group: 'security',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['dateFa', 'timeFa', 'ip'],
  },
  'account.suspended': {
    group: 'security',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['dateFa'],
  },
  'account.reactivated': {
    group: 'security',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['dateFa'],
  },
  'admin.sms_low_balance': {
    group: 'automation',
    variant: 'admin',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['providerLabel', 'balance'],
  },
  'contact.form_submitted': {
    group: 'billing',
    variant: 'admin',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['subject', 'name', 'contact', 'preview'],
  },
  'usage.quota_warning': {
    group: 'automation',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['percent', 'planName', 'used', 'max'],
  },
  'usage.quota_reached': {
    group: 'automation',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['planName', 'used', 'max'],
  },
  'support.receipt_submitted': {
    group: 'billing',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['amountToman', 'referenceCode'],
  },
  'support.receipt_approved': {
    group: 'billing',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: true, INAPP: false },
    allowedVars: ['amountToman'],
  },
  'workspace.member_added': {
    group: 'marketing',
    variant: 'user',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: false },
    allowedVars: ['workspaceName', 'roleLabel'],
  },
  'security.phone_changed': {
    group: 'security',
    variant: 'user',
    mandatory: { EMAIL: true },
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: false },
    allowedVars: ['dateFa', 'last4'],
  },
};

function smsDefaults(smsKey: string) {
  const sms = smsEvents.find((e) => e.key === smsKey);
  return sms?.defaultEnabled ?? false;
}

const SMS_LINKED_EVENTS: NotificationEventDef[] = smsEvents
  .filter((e) => e.key !== 'auth.otp')
  .map((e) => {
    const meta = SMS_TO_NOTIFICATION[e.key];
    if (!meta) throw new Error(`missing notification meta for ${e.key}`);
    return {
      key: e.key,
      ...meta,
      defaultEnabled: {
        ...meta.defaultEnabled,
        SMS: smsDefaults(e.key),
      },
    };
  });

export const notificationEvents: NotificationEventDef[] = [...AUTH_EMAIL_EVENTS, ...SMS_LINKED_EVENTS];

export function notificationEventByKey(key: string) {
  return notificationEvents.find((item) => item.key === key) ?? null;
}