export const defaultEmailTemplates: Record<
  string,
  { subject: string; preheader?: string; bodyHtml: string; bodyText: string; ctaLabel?: string }
> = {
  'auth.verify_email': {
    subject: 'تأیید ایمیل — {{brandName}}',
    preheader: 'تأیید آدرس ایمیل شما',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">سلام {{displayName}}،</p>' +
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">برای تکمیل ثبت‌نام و فعال‌سازی حساب، آدرس ایمیل خود را تأیید کنید. از دکمهٔ زیر در همین ایمیل استفاده کنید.</p>',
    bodyText: 'سلام {{displayName}}،\n\nبرای تأیید ایمیل:\n{{actionUrl}}',
    ctaLabel: 'تأیید ایمیل',
  },
  'auth.password_reset': {
    subject: 'بازیابی رمز عبور — {{brandName}}',
    preheader: 'درخواست تنظیم رمز عبور جدید',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">سلام {{displayName}}،</p>' +
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">درخواست بازیابی رمز عبور ثبت شد. برای تنظیم رمز جدید از دکمهٔ زیر استفاده کنید. اگر این درخواست از طرف شما نبود، این ایمیل را نادیده بگیرید.</p>',
    bodyText: 'سلام {{displayName}}،\n\nبرای تنظیم رمز جدید:\n{{actionUrl}}',
    ctaLabel: 'تنظیم رمز جدید',
  },
  'billing.receipt_submitted': {
    subject: 'ثبت فیش پرداخت — {{brandName}}',
    preheader: 'فیش شما در صف بررسی است',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">فیش پرداخت شما ثبت شد. پس از تأیید، از طریق ایمیل یا پنل به شما اطلاع می‌دهیم.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">فضای کاری</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{workspaceName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">مبلغ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{amountToman}} تومان</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">کد پیگیری</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{referenceCode}}</td></tr>' +
      '</table>',
    bodyText:
      'فیش پرداخت ثبت شد.\nفضای کاری: {{workspaceName}}\nمبلغ: {{amountToman}} تومان\nپیگیری: {{referenceCode}}\nپس از تأیید اطلاع می‌دهیم.',
    ctaLabel: 'مشاهدهٔ فیش‌ها',
  },
  'admin.receipt_pending': {
    subject: 'فیش جدید برای بررسی — {{brandName}}',
    preheader: 'فیش پرداخت در انتظار تأیید مدیر',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">فیش پرداخت جدیدی ثبت شده است. لطفاً در پنل مدیریت بررسی کنید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">فضای کاری</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{workspaceName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">مبلغ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{amountToman}} تومان</td></tr>' +
      '</table>',
    bodyText: 'فیش جدید {{amountToman}} تومان از {{workspaceName}}؛ بررسی در پنل مدیر.',
    ctaLabel: 'بررسی فیش‌ها',
  },
  'billing.receipt_approved': {
    subject: 'تأیید فیش پرداخت — {{brandName}}',
    preheader: 'اشتراک شما فعال شد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">فیش پرداخت شما تأیید شد و اشتراک فعال است.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">کد پیگیری</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{referenceCode}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">پلن</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{planName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">فعال تا</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{endsAtFa}}</td></tr>' +
      '</table>',
    bodyText: 'فیش تأیید شد.\nپیگیری: {{referenceCode}}\nپلن {{planName}} تا {{endsAtFa}} فعال است.',
    ctaLabel: 'مشاهدهٔ اشتراک',
  },
  'billing.receipt_rejected': {
    subject: 'رد فیش پرداخت — {{brandName}}',
    preheader: 'فیش شما تأیید نشد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">فیش یا رسید پرداخت با کد پیگیری زیر تأیید نشد. جزئیات بیشتر در پنل و در یادداشت بررسی آمده است.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">فضای کاری</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{workspaceName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">کد پیگیری</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{referenceCode}}</td></tr>' +
      '</table>' +
      '<p dir="rtl" style="margin:12px 0 0 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;line-height:1.7;color:#021739;text-align:right"><span style="color:#5f6c87">یادداشت بررسی:</span> {{reviewNote}}</p>',
    bodyText: 'فیش با پیگیری {{referenceCode}} رد شد.\n{{reviewNote}}\nجزئیات در پنل.',
    ctaLabel: 'مشاهدهٔ جزئیات',
  },
  'subscription.expiring': {
    subject: 'پایان نزدیک اشتراک — {{brandName}}',
    preheader: 'زمان تمدید اشتراک نزدیک است',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">اشتراک شما به‌زودی به پایان می‌رسد. برای ادامهٔ استفاده بدون وقفه، اشتراک را در پنل تمدید کنید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">پلن</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{planName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">مانده</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{daysLeft}} روز</td></tr>' +
      '</table>',
    bodyText: 'اشتراک {{planName}} تا {{daysLeft}} روز دیگر تمام می‌شود؛ تمدید در پنل.',
    ctaLabel: 'تمدید اشتراک',
  },
  'instagram.disconnected': {
    subject: 'قطع اتصال اینستاگرام — {{brandName}}',
    preheader: 'اتصال حساب اینستاگرام قطع شد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">اتصال حساب اینستاگرام قطع شده است. پاسخ خودکار و سایر قابلیت‌ها تا زمان اتصال مجدد کار نمی‌کنند.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">حساب</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">@{{accountName}}</td></tr>' +
      '</table>' +
      '<p dir="rtl" style="margin:12px 0 0 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">لطفاً از پنل دوباره اتصال را برقرار کنید.</p>',
    bodyText: 'اتصال اینستاگرام @{{accountName}} قطع شد؛ دوباره از پنل وصل کنید.',
    ctaLabel: 'اتصال دوبارهٔ اینستاگرام',
  },
  'subscription.expired': {
    subject: 'پایان اشتراک — {{brandName}}',
    preheader: 'اشتراک شما به پایان رسید',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">اشتراک شما به پایان رسیده است. برای ادامهٔ استفاده از خدمات، اشتراک را تمدید کنید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">پلن</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{planName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">تاریخ پایان</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{endsAtFa}}</td></tr>' +
      '</table>',
    bodyText: 'اشتراک {{planName}} در {{endsAtFa}} پایان یافت؛ برای ادامه تمدید کنید.',
    ctaLabel: 'تمدید اشتراک',
  },
  'security.password_changed': {
    subject: 'تغییر رمز عبور — {{brandName}}',
    preheader: 'رمز عبور حساب شما تغییر کرد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">رمز عبور حساب شما تغییر کرد. اگر این کار را خودتان انجام نداده‌اید، فوراً با ما تماس بگیرید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">تاریخ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{dateFa}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">ساعت</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{timeFa}}</td></tr>' +
      '</table>' +
      '<p dir="rtl" style="margin:16px 0 0 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:13px;line-height:1.6;color:#8f9bb3;text-align:right">پشتیبانی: info@directora.ir</p>',
    bodyText: 'رمز عبور در {{dateFa}} ساعت {{timeFa}} تغییر کرد.\nدر صورت نیاز: info@directora.ir',
  },
  'security.admin_login': {
    subject: 'ورود مدیر به حساب — {{brandName}}',
    preheader: 'ورود پشتیبانی ثبت شد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">یک ورود مدیریتی (پشتیبانی) به حساب شما ثبت شد. در صورت ابهام با ما تماس بگیرید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">تاریخ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{dateFa}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">ساعت</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{timeFa}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">IP</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{ip}}</td></tr>' +
      '</table>' +
      '<p dir="rtl" style="margin:16px 0 0 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:13px;line-height:1.6;color:#8f9bb3;text-align:right">پشتیبانی: info@directora.ir</p>',
    bodyText: 'ورود مدیر در {{dateFa}} ساعت {{timeFa}} از IP {{ip}}.\nپشتیبانی: info@directora.ir',
  },
  'account.suspended': {
    subject: 'تعلیق حساب — {{brandName}}',
    preheader: 'دسترسی حساب شما محدود شد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">حساب کاربری شما تعلیق شده است. برای پیگیری و رفع محدودیت با پشتیبانی تماس بگیرید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">تاریخ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{dateFa}}</td></tr>' +
      '</table>' +
      '<p dir="rtl" style="margin:16px 0 0 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:13px;line-height:1.6;color:#8f9bb3;text-align:right">پشتیبانی: info@directora.ir</p>',
    bodyText: 'حساب شما در {{dateFa}} تعلیق شد.\nپشتیبانی: info@directora.ir',
  },
  'account.reactivated': {
    subject: 'فعال‌سازی مجدد حساب — {{brandName}}',
    preheader: 'حساب شما دوباره فعال شد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">حساب کاربری شما دوباره فعال شد و می‌توانید از پنل استفاده کنید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">تاریخ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{dateFa}}</td></tr>' +
      '</table>' +
      '<p dir="rtl" style="margin:16px 0 0 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:13px;line-height:1.6;color:#8f9bb3;text-align:right">سؤال دارید؟ info@directora.ir</p>',
    bodyText: 'حساب شما در {{dateFa}} دوباره فعال شد.',
    ctaLabel: 'ورود به پنل',
  },
  'admin.sms_low_balance': {
    subject: 'کمبود اعتبار پیامک — {{brandName}}',
    preheader: 'اعتبار سرویس پیامک رو به اتمام است',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">اعتبار سرویس پیامک به حد پایین رسیده است. لطفاً در پنل مدیریت شارژ کنید تا ارسال پیامک متوقف نشود.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">ارائه‌دهنده</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{providerLabel}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">مانده اعتبار</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{balance}}</td></tr>' +
      '</table>',
    bodyText: 'اعتبار {{providerLabel}} به {{balance}} رسید؛ شارژ کنید.',
    ctaLabel: 'مشاهدهٔ درگاه‌های پیامک',
  },
  'contact.form_submitted': {
    subject: '{{subject}} — {{brandName}}',
    preheader: 'پیام تماس جدید',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">پیام تماس جدیدی در سایت ثبت شد. خلاصه در زیر آمده است؛ جزئیات کامل در پنل مدیر.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">فرستنده</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{name}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">تماس</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{contact}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">موضوع</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{subject}}</td></tr>' +
      '</table>' +
      '<p dir="rtl" style="margin:12px 0 0 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;line-height:1.7;color:#021739;text-align:right">{{preview}}</p>',
    bodyText: 'فرستنده: {{name}} ({{contact}})\nموضوع: {{subject}}\n{{preview}}',
    ctaLabel: 'مشاهدهٔ پیام‌ها',
  },
  'usage.quota_warning': {
    subject: 'هشدار سهمیه پاسخ خودکار — {{brandName}}',
    preheader: 'مصرف سهمیه رو به اتمام است',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">بخشی از سهمیهٔ ماهانهٔ پاسخ خودکار مصرف شده است. در صورت نیاز پلن را ارتقا دهید یا مصرف را در پنل بررسی کنید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">پلن</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{planName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">مصرف</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{percent}}٪</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">استفاده‌شده</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{used}} از {{max}}</td></tr>' +
      '</table>',
    bodyText: '{{percent}}٪ سهمیه پاسخ خودکار پلن {{planName}} مصرف شد ({{used}}/{{max}}).',
    ctaLabel: 'مشاهدهٔ پلن و سهمیه',
  },
  'usage.quota_reached': {
    subject: 'اتمام سهمیه پاسخ خودکار — {{brandName}}',
    preheader: 'سهمیه ماهانه تمام شد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">سهمیهٔ پاسخ خودکار ماهانهٔ پلن شما تمام شده است. پاسخ خودکار تا شروع سهمیهٔ جدید متوقف است.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">پلن</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{planName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">استفاده‌شده</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{used}} از {{max}}</td></tr>' +
      '</table>',
    bodyText:
      'سهمیه پاسخ خودکار ماهانه پلن {{planName}} تمام شد ({{used}}/{{max}}) و پاسخ خودکار تا سهمیه جدید متوقف است.',
    ctaLabel: 'ارتقا یا تمدید پلن',
  },
  'support.receipt_submitted': {
    subject: 'ثبت رسید حمایت — {{brandName}}',
    preheader: 'رسید شما ثبت شد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">رسید حمایت مالی شما ثبت شد و در صف بررسی قرار گرفت.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">مبلغ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{amountToman}} تومان</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">کد پیگیری</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{referenceCode}}</td></tr>' +
      '</table>',
    bodyText: 'رسید حمایت {{amountToman}} تومان با پیگیری {{referenceCode}} ثبت شد.',
  },
  'support.receipt_approved': {
    subject: 'تأیید رسید حمایت — {{brandName}}',
    preheader: 'از حمایت شما سپاسگزاریم',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">رسید حمایت شما تأیید شد. از همراهی و حمایت شما سپاسگزاریم.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">مبلغ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{amountToman}} تومان</td></tr>' +
      '</table>',
    bodyText: 'رسید حمایت {{amountToman}} تومان تأیید شد؛ سپاس.',
  },
  'workspace.member_added': {
    subject: 'دعوت به فضای کاری — {{brandName}}',
    preheader: 'به یک فضای کاری اضافه شدید',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">شما به یک فضای کاری در دایرکتورا اضافه شده‌اید. برای ادامه از دکمهٔ زیر وارد پنل شوید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">فضای کاری</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{workspaceName}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">نقش</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{roleLabel}}</td></tr>' +
      '</table>',
    bodyText: 'به {{workspaceName}} با نقش {{roleLabel}} اضافه شدید.',
    ctaLabel: 'ورود به پنل',
  },
  'security.phone_changed': {
    subject: 'تغییر شماره موبایل — {{brandName}}',
    preheader: 'شماره موبایل حساب تغییر کرد',
    bodyHtml:
      '<p dir="rtl" style="margin:0 0 12px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:15px;line-height:1.7;color:#021739;text-align:right">شمارهٔ موبایل مرتبط با حساب تغییر کرد. این اعلان به شمارهٔ قبلی ارسال می‌شود. اگر این تغییر را خودتان انجام نداده‌اید، فوراً با پشتیبانی تماس بگیرید.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:12px 0;width:100%">' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">تاریخ</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{dateFa}}</td></tr>' +
      '<tr><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#5f6c87;text-align:right">۴ رقم آخر قبلی</td><td style="padding:6px 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:14px;color:#021739;text-align:right;font-weight:bold">{{last4}}</td></tr>' +
      '</table>' +
      '<p dir="rtl" style="margin:16px 0 0 0;font-family:Tahoma,\'Segoe UI\',Arial,sans-serif;font-size:13px;line-height:1.6;color:#8f9bb3;text-align:right">پشتیبانی: info@directora.ir</p>',
    bodyText: 'شماره موبایل در {{dateFa}} تغییر کرد؛ {{last4}} آخر بود.\nپشتیبانی: info@directora.ir',
  },
};