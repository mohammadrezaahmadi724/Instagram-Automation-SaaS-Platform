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
  mandatory: Partial<Record<NotificationChannel, boolean>>;
  defaultEnabled: Record<NotificationChannel, boolean>;
  allowedVars: string[];
};

export const notificationEvents: NotificationEventDef[] = [
  {
    key: 'auth.verify_email',
    group: 'security',
    mandatory: { EMAIL: true },
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: false },
    allowedVars: ['displayName', 'actionUrl'],
  },
  {
    key: 'auth.password_reset',
    group: 'security',
    mandatory: { EMAIL: true },
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: false },
    allowedVars: ['displayName', 'actionUrl'],
  },
  {
    key: 'billing.receipt_submitted',
    group: 'billing',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: true },
    allowedVars: ['workspaceName', 'amountToman', 'referenceCode'],
  },
  {
    key: 'billing.receipt_approved',
    group: 'billing',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: true },
    allowedVars: ['workspaceName', 'planName', 'endsAtFa'],
  },
  {
    key: 'billing.receipt_rejected',
    group: 'billing',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: true },
    allowedVars: ['workspaceName', 'reviewNote'],
  },
  {
    key: 'contact.form_submitted',
    group: 'billing',
    mandatory: {},
    defaultEnabled: { EMAIL: true, SMS: false, INAPP: false },
    allowedVars: ['subject', 'name', 'contact', 'preview'],
  },
];

export function notificationEventByKey(key: string) {
  return notificationEvents.find((item) => item.key === key) ?? null;
}