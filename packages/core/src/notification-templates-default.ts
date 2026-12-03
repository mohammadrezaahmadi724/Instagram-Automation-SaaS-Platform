export const defaultEmailTemplates: Record<
  string,
  { subject: string; preheader?: string; bodyHtml: string; bodyText: string; ctaLabel?: string }
> = {
  'auth.verify_email': {
    subject: 'تأیید ایمیل — {{brandName}}',
    preheader: 'لینک تأیید ایمیل شما',
    bodyHtml:
      '<p>سلام {{displayName}}،</p><p>برای تأیید ایمیل روی دکمه زیر بزنید.</p><p><a href="{{actionUrl}}" style="background:#056FDF;color:#fff;padding:12px 20px;text-decoration:none;border-radius:8px;display:inline-block">{{ctaLabel}}</a></p>',
    bodyText: 'سلام {{displayName}}،\nلینک تأیید: {{actionUrl}}',
    ctaLabel: 'تأیید ایمیل',
  },
  'auth.password_reset': {
    subject: 'بازیابی رمز عبور — {{brandName}}',
    preheader: 'درخواست بازیابی رمز',
    bodyHtml:
      '<p>سلام {{displayName}}،</p><p>برای تنظیم رمز جدید از لینک زیر استفاده کنید.</p><p><a href="{{actionUrl}}" style="background:#056FDF;color:#fff;padding:12px 20px;text-decoration:none;border-radius:8px;display:inline-block">{{ctaLabel}}</a></p>',
    bodyText: 'سلام {{displayName}}،\nبازیابی رمز: {{actionUrl}}',
    ctaLabel: 'تنظیم رمز جدید',
  },
  'billing.receipt_approved': {
    subject: 'تأیید فیش پرداخت — {{brandName}}',
    bodyHtml: '<p>فیش «{{referenceCode}}» تأیید شد. اشتراک {{planName}} تا {{endsAtFa}} فعال است.</p>',
    bodyText: 'فیش تأیید شد. اشتراک {{planName}} تا {{endsAtFa}}.',
  },
  'billing.receipt_rejected': {
    subject: 'رد فیش پرداخت — {{brandName}}',
    bodyHtml: '<p>فیش فضای کاری «{{workspaceName}}» رد شد.</p><p>{{reviewNote}}</p>',
    bodyText: 'فیش رد شد.\n{{reviewNote}}',
  },
  'contact.form_submitted': {
    subject: 'پیام تماس جدید — {{subject}}',
    bodyHtml:
      '<p>فرستنده: {{name}} ({{contact}})</p><p>موضوع: {{subject}}</p><p>{{preview}}</p>',
    bodyText: 'فرستنده: {{name}} ({{contact}})\nموضوع: {{subject}}\n{{preview}}',
  },
};