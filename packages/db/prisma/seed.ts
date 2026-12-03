import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_ABOUT_DRAFT,
  DEFAULT_ENAMAD_BADGE_HTML,
  DEFAULT_SITE_BUSINESS,
  DEFAULT_PRIVACY_PUBLISHED,
  DEFAULT_SITE_FOOTER,
  DEFAULT_TERMS_PUBLISHED,
  defaultAuthMethodsSetting,
} from '@directora/core';
import { getPrisma } from '../src/client.ts';
import { backfillSiteHeaderSupportLink } from '../src/header-support-backfill.ts';

try {
  process.loadEnvFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.env'));
} catch {
  // CI can inject DATABASE_URL without a file.
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('seed: DATABASE_URL is required');
  process.exit(1);
}

const prisma = getPrisma(databaseUrl);

// قیمت، سقف اجرا و فلگ‌ها جای‌نگهدارند. Super Admin در پرامپت پرداخت آن‌ها را عوض می‌کند.
const plans = [
  {
    code: 'FREE_TRIAL',
    nameFa: 'آزمایشی',
    priceRial: 0n,
    durationDays: 7,
    maxInstagramAccounts: 1,
    maxMonthlyExecutions: 100,
    minFollowers: 0,
    maxFollowers: null,
    featuresJson: { aiReply: false, smsAddon: false, formBuilder: false, showcase: false },
  },
  {
    code: 'GROWTH_UNDER_25K',
    nameFa: 'رشد',
    priceRial: 4_900_000n,
    durationDays: 30,
    maxInstagramAccounts: 1,
    maxMonthlyExecutions: 2_000,
    minFollowers: 0,
    maxFollowers: 24_999,
    featuresJson: { aiReply: false, smsAddon: false, formBuilder: false, showcase: false },
  },
  {
    code: 'PRO_OVER_25K',
    nameFa: 'حرفه‌ای',
    priceRial: 9_900_000n,
    durationDays: 30,
    maxInstagramAccounts: 3,
    maxMonthlyExecutions: 20_000,
    minFollowers: 25_000,
    maxFollowers: null,
    featuresJson: { aiReply: true, smsAddon: false, formBuilder: false, showcase: false },
  },
  {
    code: 'AGENCY',
    nameFa: 'آژانس',
    priceRial: 29_900_000n,
    durationDays: 30,
    maxInstagramAccounts: 10,
    maxMonthlyExecutions: 100_000,
    minFollowers: 0,
    maxFollowers: null,
    featuresJson: { aiReply: true, smsAddon: true, formBuilder: true, showcase: true },
  },
] as const;

const settings = [
  {
    key: 'billing.card_to_card',
    valueJson: {
      cardNumber: '',
      iban: '',
      accountHolderName: 'شماره کارت را در /admin/settings وارد کنید',
    },
  },
  {
    key: 'support.contact',
    valueJson: { telegram: '', whatsapp: '', phone: '', email: '' },
  },
  {
    key: 'site.business',
    valueJson: DEFAULT_SITE_BUSINESS,
  },
  {
    key: 'site.trust_badges',
    valueJson: { enamadHtml: DEFAULT_ENAMAD_BADGE_HTML, samandehiHtml: '' },
  },
  {
    key: 'site.footer',
    valueJson: DEFAULT_SITE_FOOTER,
  },
  {
    key: 'site.about',
    valueJson: { published: null, draft: DEFAULT_ABOUT_DRAFT },
  },
  {
    key: 'site.terms',
    valueJson: { published: DEFAULT_TERMS_PUBLISHED, draft: DEFAULT_TERMS_PUBLISHED },
  },
  {
    key: 'site.privacy',
    valueJson: { published: DEFAULT_PRIVACY_PUBLISHED, draft: DEFAULT_PRIVACY_PUBLISHED },
  },
  {
    key: 'site.refund_policy',
    valueJson: {
      published: null,
      draft: {
        title: 'شرایط خرید و بازگشت وجه',
        body: 'پیش‌نویس — متن حقوقی نهایی را قبل از انتشار وارد کنید.',
      },
    },
  },
  {
    key: 'payment.support',
    valueJson: {
      enabled: true,
      cardNumber: '',
      accountHolderName: 'نام صاحب کارت را در /admin/settings وارد کنید',
      suggestedAmountsRial: ['500000', '1000000', '3000000'],
      customAmountEnabled: true,
      minAmountRial: '100000',
      maxAmountRial: '50000000',
      pageTitle: 'حمایت از توسعهٔ دایرکتورا',
      pageIntro: 'پرداخت فقط کارت‌به‌کارت است؛ درگاه آنلاین در این صفحه وجود ندارد.',
    },
  },
];

const help = [
  {
    slug: 'getting-started',
    titleFa: 'شروع کار',
    icon: 'ش',
    article: {
      slug: 'otp-and-trial',
      titleFa: 'ورود با کد یک‌بارمصرف و دورهٔ آزمایشی',
      summaryFa: 'با شماره موبایل وارد می‌شوید و هفت روز آزمایشی می‌گیرید.',
      bodyMd:
        'ورود فقط با کد یک‌بارمصرف پیامکی است. پس از ورود، فضای کاری شما ساخته می‌شود و پلن آزمایشی هفت‌روزه فعال است. رمز عبور اینستاگرام هیچ‌جا خواسته نمی‌شود.',
    },
  },
  {
    slug: 'instagram-connect',
    titleFa: 'اتصال پیج اینستاگرام',
    icon: 'ا',
    article: {
      slug: 'official-connect',
      titleFa: 'اتصال رسمی بدون رمز عبور',
      summaryFa: 'فقط حساب حرفه‌ای بیزنس یا کریتور از مسیر Meta وصل می‌شود.',
      bodyMd:
        'اتصال از OAuth رسمی اینستاگرام است. حساب شخصی پذیرفته نمی‌شود. توکن در حالت سکون رمز می‌شود و در صفحه نمایش داده نمی‌شود.',
    },
  },
  {
    slug: 'comment-to-dm',
    titleFa: 'کامنت به دایرکت و پاسخ خودکار',
    icon: 'د',
    article: {
      slug: 'build-a-rule',
      titleFa: 'ساخت دستور و پیش‌نمایش دایرکت',
      summaryFa: 'کلیدواژه را بگذارید و پاسخ را پیش از فعال‌سازی ببینید.',
      bodyMd:
        'از صفحهٔ دستورها یک اتوماسیون کامنت‌به‌دایرکت بسازید. تطبیق می‌تواند دقیق، شامل، یا هر پیامی باشد. پیش‌نمایش، شکل پیام را نشان می‌دهد و دادهٔ زندهٔ مشتری نیست.',
    },
  },
  {
    slug: 'instagram-limits',
    titleFa: 'محدودیت‌های رسمی اینستاگرام',
    icon: 'م',
    article: {
      slug: 'messaging-windows',
      titleFa: 'پنجرهٔ ۲۴ ساعته و پاسخ خصوصی هفت‌روزه',
      summaryFa: 'دایرکت سرد ارسال نمی‌شود و هر کامنت فقط یک پاسخ خصوصی دارد.',
      bodyMd:
        'دایرکت و ریپلای استوری فقط تا ۲۴ ساعت پس از اقدام کاربر ارسال می‌شود. پاسخ خصوصی به هر کامنت یک بار و تا هفت روز است. پیام انبوه، اسکرپ فالوور و فالو یا آنفالو خودکار در دایرکتورا نیست.',
    },
  },
  {
    slug: 'billing',
    titleFa: 'پرداخت و خرید اشتراک',
    icon: 'پ',
    article: {
      slug: 'card-to-card',
      titleFa: 'کارت‌به‌کارت و انتظار تأیید',
      summaryFa: 'مبلغ را واریز می‌کنید و شماره پیگیری را ثبت می‌کنید.',
      bodyMd:
        'پرداخت نسخهٔ فعلی کارت‌به‌کارت است. مبلغ را سرور از قیمت پلن می‌خواند. پس از ثبت فیش، وضعیت «در انتظار بررسی» می‌ماند تا مدیر آن را تأیید کند. پلن‌ها بر اساس سقف دنبال‌کننده جدا شده‌اند. درگاه آنلاین هنوز فعال نیست.',
    },
  },
  {
    slug: 'policies',
    titleFa: 'قوانین و مقررات',
    icon: 'ق',
    article: {
      slug: 'legal-pages',
      titleFa: 'حریم خصوصی، شرایط و حذف داده',
      summaryFa: 'متن‌های حقوقی عمومی محصول اینجاست.',
      bodyMd:
        'سیاست حفظ حریم خصوصی در /privacy، شرایط استفاده در /terms و راهنمای حذف داده در /data-deletion است. قطع اتصال پیج از داخل پنل توکن را پاک می‌کند.',
    },
  },
];

for (const plan of plans) {
  await prisma.plan.upsert({
    where: { code: plan.code },
    create: { ...plan, isActive: true },
    update: {
      nameFa: plan.nameFa,
      priceRial: plan.priceRial,
      durationDays: plan.durationDays,
      maxInstagramAccounts: plan.maxInstagramAccounts,
      maxMonthlyExecutions: plan.maxMonthlyExecutions,
      minFollowers: plan.minFollowers,
      maxFollowers: plan.maxFollowers,
      featuresJson: plan.featuresJson,
      isActive: true,
    },
  });
}

for (const setting of settings) {
  await prisma.systemSetting.upsert({
    where: { key: setting.key },
    create: setting,
    update: {},
  });
}

const existingAuthMethods = await prisma.systemSetting.findUnique({ where: { key: 'auth.methods' } });
if (!existingAuthMethods) {
  await prisma.systemSetting.create({
    data: { key: 'auth.methods', valueJson: defaultAuthMethodsSetting() as object },
  });
}

for (const [index, category] of help.entries()) {
  const saved = await prisma.helpCategory.upsert({
    where: { slug: category.slug },
    create: {
      slug: category.slug,
      titleFa: category.titleFa,
      icon: category.icon,
      sortOrder: index,
      isActive: true,
    },
    update: { titleFa: category.titleFa, icon: category.icon, sortOrder: index, isActive: true },
  });
  await prisma.helpArticle.upsert({
    where: { slug: category.article.slug },
    create: {
      categoryId: saved.id,
      slug: category.article.slug,
      titleFa: category.article.titleFa,
      summaryFa: category.article.summaryFa,
      bodyMd: category.article.bodyMd,
      sortOrder: 0,
      isPublished: true,
    },
    update: {
      titleFa: category.article.titleFa,
      summaryFa: category.article.summaryFa,
      bodyMd: category.article.bodyMd,
      isPublished: true,
    },
  });
}

const { defaultEmailTemplates, notificationEvents, smsEvents } = await import('@directora/core');

for (const event of notificationEvents) {
  await prisma.notificationEventSetting.upsert({
    where: { eventKey: event.key },
    create: {
      eventKey: event.key,
      emailEnabled: event.defaultEnabled.EMAIL,
      smsEnabled: event.defaultEnabled.SMS,
      inappEnabled: event.defaultEnabled.INAPP,
    },
    update: {
      emailEnabled: event.defaultEnabled.EMAIL,
      smsEnabled: event.defaultEnabled.SMS,
      inappEnabled: event.defaultEnabled.INAPP,
    },
  });
}

await prisma.notificationEventSetting.upsert({
  where: { eventKey: 'contact.form_submitted' },
  create: {
    eventKey: 'contact.form_submitted',
    emailEnabled: true,
    smsEnabled: true,
    inappEnabled: false,
  },
  update: { emailEnabled: true, smsEnabled: true },
});

for (const event of smsEvents) {
  await prisma.notificationEventSetting.upsert({
    where: { eventKey: event.key },
    create: {
      eventKey: event.key,
      emailEnabled: notificationEvents.find((item) => item.key === event.key)?.defaultEnabled.EMAIL ?? false,
      smsEnabled: event.defaultEnabled,
      inappEnabled: notificationEvents.find((item) => item.key === event.key)?.defaultEnabled.INAPP ?? false,
    },
    update: { smsEnabled: event.defaultEnabled },
  });
}

await prisma.systemSetting.upsert({
  where: { key: 'sms.service_paused' },
  create: { key: 'sms.service_paused', valueJson: { paused: false } as object },
  update: {},
});
await prisma.systemSetting.upsert({
  where: { key: 'sms.low_balance_threshold' },
  create: { key: 'sms.low_balance_threshold', valueJson: { value: 50000 } as object },
  update: {},
});

const marketingWindow = await prisma.systemSetting.findUnique({ where: { key: 'marketing.sms_window' } });
if (!marketingWindow) {
  await prisma.systemSetting.create({
    data: { key: 'marketing.sms_window', valueJson: { start: '09:00', end: '21:00' } as object },
  });
}

for (const [eventKey, tpl] of Object.entries(defaultEmailTemplates)) {
  await prisma.emailTemplate.upsert({
    where: { eventKey },
    create: {
      eventKey,
      subject: tpl.subject,
      preheader: tpl.preheader ?? null,
      bodyHtml: tpl.bodyHtml,
      bodyText: tpl.bodyText,
      ctaLabel: tpl.ctaLabel ?? null,
    },
    update: {},
  });
}

await prisma.billingPromoCode.upsert({
  where: { code: 'DIRECTAM10' },
  create: {
    code: 'DIRECTAM10',
    percentOff: 10,
    maxRedemptions: 1000,
    isActive: true,
  },
  update: { isActive: true, percentOff: 10 },
});

await backfillSiteHeaderSupportLink(prisma);

const blogCategory = await prisma.blogCategory.upsert({
  where: { slug: 'guides' },
  create: { slug: 'guides', nameFa: 'راهنما', summary: 'راهنمای اتوماسیون اینستاگرام (پیش‌نویس seed)' },
  update: {},
});

await prisma.blogPost.upsert({
  where: { slug: 'instagram-auto-dm-draft' },
  create: {
    slug: 'instagram-auto-dm-draft',
    title: 'راهنمای پاسخ خودکار دایرکت (پیش‌نویس)',
    excerpt: 'این مقاله فقط به‌صورت پیش‌نویس در seed است و منتشر نشده است.',
    bodyHtml:
      '<p>محتوای نمونه برای تست CMS — قبل از انتشار در پنل ادمین ویرایش و تأیید شود.</p>',
    status: 'DRAFT',
    categoryId: blogCategory.id,
    tags: ['اینستاگرام', 'اتوماسیون'],
    metaTitle: 'پاسخ خودکار دایرکت اینستاگرام',
    metaDescription:
      'راهنمای تنظیم پاسخ خودکار دایرکت با API رسمی متا برای کسب‌وکارهای ایرانی؛ این متن نمونه seed است و باید قبل انتشار بازبینی شود.',
  },
  update: { status: 'DRAFT' },
});

await prisma.featureLanding.upsert({
  where: { slug: 'auto-dm' },
  create: {
    slug: 'auto-dm',
    titleFa: 'پاسخ خودکار دایرکت',
    excerpt: 'لندینگ قابلیت — پیش‌نویس seed',
    bodyHtml: '<p>توضیح قابلیت پاسخ خودکار. فقط پیش‌نویس.</p>',
    status: 'DRAFT',
    ctaLabel: 'شروع رایگان',
    ctaHref: '/login',
    blogLinkSlug: 'instagram-auto-dm-draft',
    sortOrder: 1,
    metaTitle: 'پاسخ خودکار دایرکت | دایرکتورا',
    metaDescription:
      'اتوماسیون پاسخ دایرکت اینستاگرام با رعایت قوانین متا. این صفحه در seed پیش‌نویس است و برای ایندکس منتشر نشده است.',
  },
  update: { status: 'DRAFT' },
});

await prisma.$disconnect();
console.log(
  `seed: ${plans.length} plans, ${settings.length} settings, ${help.length} help categories, email templates`,
);
