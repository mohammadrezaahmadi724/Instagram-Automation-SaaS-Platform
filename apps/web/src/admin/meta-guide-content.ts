export type MetaGuideStep = {
  id: string;
  title: string;
  body: string;
  copyKeys?: Array<
    | 'oauthRedirect'
    | 'webhook'
    | 'deauthorize'
    | 'dataDeletion'
    | 'privacy'
    | 'terms'
    | 'dataDeletionInstructions'
    | 'scopes'
    | 'webhookFields'
  >;
  docUrl: string;
};

export const META_GUIDE_DISCLAIMER =
  'نام دکمه‌ها در رابط Meta ممکن است تغییر کند؛ لینک مستند رسمی کنار هر گام است.';

export const META_GUIDE_STEPS: MetaGuideStep[] = [
  {
    id: 'developer-account',
    title: '۱. حساب Meta Developer',
    body: 'با حساب فیسبوک مدیر وارد developers.facebook.com شوید و ثبت‌نام Developer را تکمیل کنید.',
    docUrl: 'https://developers.facebook.com/docs/development/register',
  },
  {
    id: 'create-app',
    title: '۲. ساخت اپ Business',
    body: 'Create App → نوع Business (گاهی Other → Business) → نام اپ و ایمیل تماس.',
    docUrl: 'https://developers.facebook.com/docs/development/create-an-app',
  },
  {
    id: 'instagram-product',
    title: '۳. محصول Instagram',
    body: 'محصول Instagram را اضافه کنید و «API setup with Instagram login» را انتخاب کنید.',
    docUrl: 'https://developers.facebook.com/docs/instagram-platform',
  },
  {
    id: 'app-credentials',
    title: '۴. App ID و App Secret',
    body:
      'در جریان Instagram Login ممکن است شناسهٔ جداگانه در بخش Instagram نمایش داده شود؛ ' +
      'کد دایرکتورا در authorize و exchange از همان META_APP_ID و META_APP_SECRET استفاده می‌کند ' +
      '(client_id در instagram.com/oauth/authorize و client_secret در graph). ' +
      'مقادیر را فقط در .env سرور بگذارید؛ هرگز در repo یا چت نیاید.',
    docUrl: 'https://developers.facebook.com/docs/instagram-platform/overview',
  },
  {
    id: 'oauth-redirect',
    title: '۵. OAuth Redirect URI',
    body: 'Redirect URI را دقیقاً مطابق آدرس کپی‌شده (HTTPS، بدون / اضافی) در تنظیمات اپ ثبت کنید.',
    copyKeys: ['oauthRedirect'],
    docUrl: 'https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login',
  },
  {
    id: 'webhook',
    title: '۶. Webhook',
    body: 'Callback URL و Verify token را وارد کنید و Verify and save بزنید (Meta یک GET با hub.* می‌زند).',
    copyKeys: ['webhook'],
    docUrl: 'https://developers.facebook.com/docs/graph-api/webhooks/getting-started',
  },
  {
    id: 'subscribe-fields',
    title: '۷. Subscribe به فیلدها',
    body: 'فیلدهای زیر را subscribe کنید؛ پردازش‌گر رویداد همین فیلدها را می‌شناسد.',
    copyKeys: ['webhookFields'],
    docUrl: 'https://developers.facebook.com/docs/instagram-platform/webhooks',
  },
  {
    id: 'scopes',
    title: '۸. مجوزها (Scopes)',
    body: 'در OAuth دقیقاً این scopeها را بخواهید (مطابق کد):',
    copyKeys: ['scopes'],
    docUrl: 'https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/overview',
  },
  {
    id: 'compliance-urls',
    title: '۹. Deauthorize، حذف داده و صفحات قانونی',
    body: 'آدرس‌های زیر را در تنظیمات اپ Meta و فرم‌ها ثبت کنید.',
    copyKeys: ['deauthorize', 'dataDeletion', 'privacy', 'terms', 'dataDeletionInstructions'],
    docUrl: 'https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback',
  },
  {
    id: 'development-mode',
    title: '۱۰. حالت Development و تستر',
    body:
      'در Development فقط Admin/Developer/Tester اپ می‌توانند OAuth بزنند. حساب اینستاگرام باید Professional ' +
      '(Business/Creator) باشد؛ کاربر را به‌عنوان Instagram Tester اضافه کنید.',
    docUrl: 'https://developers.facebook.com/docs/development/build-and-test/test-users',
  },
  {
    id: 'app-review',
    title: '۱۱. App Review و Business Verification',
    body:
      'برای مشتریان واقعی معمولاً App Review (Advanced) و Business Verification لازم است؛ زمان‌بر و خارج از کنترل ماست. ' +
      'وضعیت در roadmap باز است؛ زمان قطعی وعده ندهید.',
    docUrl: 'https://developers.facebook.com/docs/app-review',
  },
  {
    id: 'server-deploy',
    title: '۱۲. استقرار روی سرور (ATLAS)',
    body:
      'مقادیر .env را روی سرور بگذارید، سرویس‌ها را ری‌استارت کنید، وضعیت‌ها سبز شوند، «تست تأیید webhook» را بزنید، ' +
      'یک حساب آزمایشی وصل کنید؛ فقط پس از تأیید INSTAGRAM_API_MODE=live شود (این پنل آن را تغییر نمی‌دهد).',
    docUrl: 'https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/overview',
  },
];

export const META_GUIDE_PROGRESS_KEY = 'directora_meta_guide_progress_v1';