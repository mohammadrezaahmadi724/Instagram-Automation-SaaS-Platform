export type RouteRole = 'guest' | 'user' | 'admin';

export type QaRoute = {
  path: string;
  role: RouteRole;
  status: 'implemented' | 'planned';
  group: string;
  note?: string;
};

/** Routes from پرامت 06e; `planned` = not shipped yet (crawl skips). */
export const QA_ROUTES: QaRoute[] = [
  { path: '/', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/login', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/signup', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/forgot-password', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/reset-password', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/verify-email', role: 'guest', status: 'implemented', group: 'عمومی' },
  {
    path: '/unsubscribe/__TOKEN__',
    role: 'guest',
    status: 'implemented',
    group: 'عمومی',
    note: 'placeholder __TOKEN__',
  },
  {
    path: '/preferences/[token]',
    role: 'guest',
    status: 'planned',
    group: 'عمومی',
    note: 'صفحه در repo نیست',
  },
  { path: '/privacy', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/terms', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/contact', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/support-us', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/data-deletion', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/en/privacy', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/en/data-deletion', role: 'guest', status: 'implemented', group: 'عمومی' },
  { path: '/app', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/instagram', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/automations', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/automations/faq', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/automations/new', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/contacts', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/sms', role: 'user', status: 'implemented', group: 'پنل کاربر', note: '07c-2 placeholders' },
  { path: '/app/orders', role: 'user', status: 'implemented', group: 'پنل کاربر', note: '07c-2 placeholders' },
  { path: '/app/wallet', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/reports', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  {
    path: '/app/automations/__RULE_ID__',
    role: 'user',
    status: 'implemented',
    group: 'پنل کاربر',
    note: 'placeholder __RULE_ID__',
  },
  { path: '/app/logs', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/billing', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/notifications', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/settings/accounts', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/settings/security', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/help', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/app/settings', role: 'user', status: 'implemented', group: 'پنل کاربر' },
  { path: '/admin', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/users', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/plans', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/promo-codes', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/site/home', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/site/header', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/receipts', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/help', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/settings', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/settings/auth', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/settings/meta', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/integrations/meta', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/messaging/sms', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/messaging/sms/logs', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/messaging/email', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/messaging/email/logs', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  {
    path: '/admin/messaging/templates',
    role: 'admin',
    status: 'planned',
    group: 'پنل مدیر',
    note: 'بدهی 06c',
  },
  {
    path: '/admin/messaging/events',
    role: 'admin',
    status: 'planned',
    group: 'پنل مدیر',
    note: 'بدهی 06c',
  },
  {
    path: '/admin/marketing',
    role: 'admin',
    status: 'planned',
    group: 'پنل مدیر',
    note: 'فقط زیرمسیرها',
  },
  {
    path: '/admin/marketing/segments',
    role: 'admin',
    status: 'planned',
    group: 'پنل مدیر',
    note: 'UI ویزارد کامل نیست',
  },
  { path: '/admin/marketing/campaigns', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  {
    path: '/admin/marketing/campaigns/new',
    role: 'admin',
    status: 'planned',
    group: 'پنل مدیر',
  },
  {
    path: '/admin/marketing/campaigns/__ID__',
    role: 'admin',
    status: 'planned',
    group: 'پنل مدیر',
  },
  { path: '/admin/marketing/consent', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
  { path: '/admin/audit', role: 'admin', status: 'implemented', group: 'پنل مدیر' },
];

export function routesForRole(role: RouteRole) {
  return QA_ROUTES.filter((route) => route.status === 'implemented' && route.role === role);
}