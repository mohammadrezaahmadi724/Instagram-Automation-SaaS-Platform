export type AboutCmsSection = {
  title?: string;
  body?: string;
  bullets?: string[];
};

export type AboutCmsDocument = {
  heroTitle?: string;
  heroSubtitle?: string;
  intro?: AboutCmsSection;
  mission?: AboutCmsSection;
  whyDirectora?: AboutCmsSection;
};

export const DEFAULT_ABOUT_DRAFT: AboutCmsDocument = {
  heroTitle: 'درباره دایرکتورا',
  heroSubtitle: 'پیش‌نویس — قبل از انتشار بازبینی کنید',
  intro: {
    title: 'معرفی',
    body: 'دایرکتورا بستر SaaS برای اتوماسیون پاسخ دایرکت اینستاگرام با API رسمی متا است. این متن پیش‌نویس seed است.',
  },
  mission: {
    title: 'مأموریت',
    body: 'کمک به کسب‌وکارهای ایرانی برای پاسخ‌گویی سریع‌تر در دایرکت، بدون دور زدن قوانین پلتفرم.',
  },
  whyDirectora: {
    title: 'چرا دایرکتورا',
    bullets: [
      'اتصال فقط با OAuth رسمی متا',
      'بدون دریافت یا ذخیرهٔ رمز عبور اینستاگرام',
      'پشتیبانی از حساب‌های Business/Creator',
    ],
  },
};