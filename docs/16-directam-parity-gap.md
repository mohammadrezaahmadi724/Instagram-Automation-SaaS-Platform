# جدول شکاف برابری با Directam — پرامت ۰۷ (فاز ۰)

وضعیت سند: فاز ۰ (فقط خواندن repo؛ بدون کد ویژگی)  
تاریخ به‌روزرسانی: ۱۴۰۴/۰۹/۱۲ (۲۰۲۵-12-02)  
مرجع پرامت: پرامت ۰۷ — بخش ۳.۱

## ۱. سیاههٔ مسیرهای فعلی (منبع: `apps/web/app/**` و `qa-routes.ts`)

### ۱.۱ صفحات عمومی / مهمان

| مسیر | فایل | وضعیت در QA |
| --- | --- | --- |
| `/` | `app/page.tsx` | implemented |
| `/login` | `app/login/page.tsx` | implemented |
| `/signup` | `app/signup/page.tsx` | implemented |
| `/forgot-password` | `app/forgot-password/page.tsx` | implemented |
| `/reset-password` | `app/reset-password/page.tsx` | implemented |
| `/verify-email` | `app/verify-email/page.tsx` | implemented |
| `/unsubscribe/[token]` | `app/unsubscribe/[token]/page.tsx` | implemented (`__TOKEN__` در e2e) |
| `/preferences/[token]` | **وجود ندارد** | planned |
| `/privacy` | `app/privacy/page.tsx` | implemented |
| `/terms` | `app/terms/page.tsx` | implemented |
| `/contact` | `app/contact/page.tsx` | implemented |
| `/data-deletion` | `app/data-deletion/page.tsx` | implemented |
| `/overview` | `app/overview/page.tsx` | خارج از qa-routes (صفحهٔ داخلی/معرفی) |
| `/design` | `app/design/page.tsx` | خارج از qa-routes (کاتالوگ طراحی) |

### ۱.۲ پنل کاربر (`/app/**`)

| مسیر | فایل | در منوی `panel-shell.tsx` | وضعیت QA |
| --- | --- | --- | --- |
| `/app` | `app/app/page.tsx` | داشبورد | implemented |
| `/app/instagram` | `app/app/instagram/page.tsx` | اتصال اینستاگرام | implemented |
| `/app/automations` | `app/app/automations/page.tsx` | دستورها (تکی) | implemented |
| `/app/automations/new` | `app/app/automations/new/page.tsx` | — (لینک از فهرست) | implemented |
| `/app/automations/[id]` | `app/app/automations/[id]/page.tsx` | — | implemented |
| `/app/logs` | `app/app/logs/page.tsx` | گزارش | implemented |
| `/app/billing` | `app/app/billing/page.tsx` | صورتحساب / اشتراک | implemented |
| `/app/help` | `app/app/help/page.tsx` | راهنما | implemented |
| `/app/settings` | `app/app/settings/page.tsx` | تنظیمات (+ نشست‌ها در همان صفحه) | implemented |
| `/app/notifications` | **وجود ندارد** | — | planned |
| `/app/automations?cat=*` | **query پشتیبانی نمی‌شود** | — | — |
| `/app/automations/faq` | **وجود ندارد** | — | — |
| `/app/automations/new?kind=*` | **پارامتر kind UI ندارد** | — | — |
| `/app/contacts` | **وجود ندارد** | — | — |
| `/app/sms` | **وجود ندارد** | — | — |
| `/app/pricing` | **وجود ندارد** (تعرفه داخل `/app/billing`) | — | — |
| `/app/orders` | **وجود ندارد** | — | — |
| `/app/wallet` | **موجود** (`/app/wallet`؛ شارژ آنلاین ADR-007) | — | — |
| `/app/reports` | **وجود ندارد** (`/app/logs` نزدیک است) | — | — |
| `/app/settings/accounts` | **وجود ندارد** (اینستاگرام در `/app/instagram`) | — | — |
| `/app/settings/security` | **موجود** (`/app/settings/security`) | — | 07c-4 |
| `/app/profile` | **وجود ندارد** | — | — |

### ۱.۳ پنل مدیر (`/admin/**`)

| مسیر | فایل | در منوی `admin-shell.tsx` | وضعیت QA |
| --- | --- | --- | --- |
| `/admin` | `app/admin/page.tsx` | داشبورد | implemented |
| `/admin/users` | `app/admin/users/page.tsx` | کاربران | implemented |
| `/admin/plans` | `app/admin/plans/page.tsx` | پلن‌ها | implemented |
| `/admin/receipts` | `app/admin/receipts/page.tsx` | فیش‌ها | implemented |
| `/admin/messaging/sms` | `app/admin/messaging/sms/page.tsx` | پیامک | implemented |
| `/admin/messaging/sms/logs` | `app/admin/messaging/sms/logs/page.tsx` | لاگ پیامک | implemented |
| `/admin/messaging/email` | `app/admin/messaging/email/page.tsx` | ایمیل | implemented |
| `/admin/messaging/email/logs` | `app/admin/messaging/email/logs/page.tsx` | لاگ ایمیل | implemented |
| `/admin/marketing/campaigns` | `app/admin/marketing/campaigns/page.tsx` | کمپین | implemented |
| `/admin/marketing/consent` | `app/admin/marketing/consent/page.tsx` | رضایت | implemented |
| `/admin/settings/auth` | `app/admin/settings/auth/page.tsx` | روش‌های ورود | implemented |
| `/admin/settings/meta` | `app/admin/settings/meta/page.tsx` | راهنمای Meta (06g) | implemented |
| `/admin/settings` | `app/admin/settings/page.tsx` | تنظیمات عمومی | implemented |
| `/admin/help` | `app/admin/help/page.tsx` | راهنما (مدیر) | implemented |
| `/admin/audit` | `app/admin/audit/page.tsx` | Audit | implemented |
| `/admin/marketing` | **page ندارد** | — | planned |
| `/admin/marketing/segments` | **وجود ندارد** | — | planned |
| `/admin/marketing/campaigns/new` | **وجود ندارد** | — | planned |
| `/admin/messaging/templates` | **وجود ندارد** | — | planned |
| `/admin/messaging/events` | **وجود ندارد** | — | planned |
| `/admin/integrations/meta` | — | پیاده (07a) | — |
| CRM: صندوق، تیکت، وظیفه، کد تخفیف، CMS ادمین، CSV، پروفایل ۳۶۰ | **وجود ندارد** | — | — |

### ۱.۴ خلاصهٔ شکاف مسیر در برابر `qa-routes.ts`

- **implemented در کد و QA:** مسیرهای لیست‌شده در `apps/web/e2e/qa-routes.ts` با `status: 'implemented'` (۲۵ مسیر کاربری/مدیر/مهمان + placeholderها).
- **planned در QA ولی در repo نیست:** `/preferences/[token]`، `/app/notifications`، `/admin/marketing`، segments، templates، events، campaigns/new|detail.
- **در پرامت 07 و Directam لازم است ولی در QA هنوز ثبت نشده:** اکثر مسیرهای ۳.۱ (contacts، orders، wallet، sms، reports، integrations/meta، CRM ادمین).

---

## ۲. وضعیت مدل داده (Prisma) مرتبط با شکاف

| حوزه Directam | مدل در schema | یادداشت |
| --- | --- | --- |
| دستور / اتوماسیون | `AutomationRule`, `AutomationLog` | فقط نوع «پاسخ خودکار» سطح MVP؛ kind جدا (form/showcase/faq/payment) ندارد |
| اینستاگرام | `InstagramAccount` | OAuth + توکن رمز‌شده |
| اشتراک / پرداخت | `Plan`, `Subscription`, `PaymentReceipt` | کارت‌به‌کارت ADR-018؛ مدل `Order` جدا نیست |
| کیف پول | `WorkspaceWallet`, `WalletLedgerEntry` | شارژ دستی ادمین ADR-022؛ درگاه آنلاین ADR-007 |
| مخاطبین / CRM | **ندارد** (فاز ۶ roadmap: باقی‌مانده) | — |
| تیکت / وظیفه پیگیری | **ندارد** | — |
| کد تخفیف | **ندارد** | — |
| اعلان درون‌برنامه | `InAppNotification` | UI `/app/notifications` نیست |
| راهنما | `HelpCategory`, `HelpArticle` | خواندن در `/app/help`؛ CMS ادمین محدود در `/admin/help` |
| تنظیمات Meta در DB | — | `IntegrationSetting` + `/admin/integrations/meta` (07a) |
| پیامک / ایمیل | `SmsProviderConfig`, `EmailProviderConfig`, … | ادمین دارد؛ صفحهٔ کاربر `/app/sms` ندارد |

---

## ۳. منوی فعلی در برابر پرامت ۳.۲ / ۳.۵

### پنل کاربر (`panel-shell.tsx`) — الان

1. داشبورد → `/app`  
2. اینستاگرام → `/app/instagram`  
3. دستورها → **یک آیتم** `/app/automations` (بدون ۶ زیرآیتم و بدون `cat`)  
4. گزارش → `/app/logs`  
5. صورتحساب → `/app/billing`  
6. راهنما → `/app/help`  
7. تنظیمات → `/app/settings`  

**کم است:** مخاطبین، پیامک، خرید اشتراک (جدا)، سفارش‌ها، کیف پول، گروه دستورها با chevron، CTA «تمدید یا ارتقا» در پایین سایدبار، هدر «ایجاد سریع»، ⌘K، منوی ۴ آیتمی هدر.

### پنل مدیر (`admin-shell.tsx`) — الان

گروه‌های تخت: نمای کلی، کاربران، پلن‌ها، پرداخت‌ها، پیامک، ایمیل، مارکتینگ، تنظیمات (+ meta، auth، audit، help). **کم است:** صندوق موارد جدید، تیکت، وظیفه، CRM ۳۶۰، کد تخفیف، CMS، جستجوی سراسری، ساختار ۳.۵.

---

## ۴. جدول شکاف قابلیت (Directam → Directora)

وضعیت: **موجود** = در repo با منطق واقعی؛ **ناقص** = صفحه/مدل هست ولی با Directam هم‌تراز نیست؛ **جدید** = اصلاً نیست.

| قابلیت Directam | URL Directam | مسیر / محل فعلی دایرکتورا | وضعیت | فاز |
| --- | --- | --- | --- | --- |
| داشبورد کاربر | `/dashboard` | `/app` | ناقص (KPI/چک‌لیست داریم؛ ردیف آموزش، کارت پیج/اشتراک، ۴ شاخص Directam نیست) | 07b + 07c |
| اتصال اینستاگرام | `/connect` | `/app/instagram` | ناقص (OAuth/mock؛ متن env در برخی حالت‌ها؛ بدون «به‌زودی» یکپارچه 07a) | 07a + 07c |
| همه دستورها | `/automations` | `/app/automations` | ناقص (لیست ساده؛ بدون تب cat، فیلتر، کارت کامل، ⋮) | 07c |
| پاسخ خودکار | `?cat=auto` | همان فهرست (بدون cat) | ناقص | 07c |
| فرم‌ساز | `?cat=form` | **وجود ندارد** | جدید | 07c |
| ویترین‌ساز | `?cat=showcase` | **وجود ندارد** | جدید | 07c |
| سوالات متداول | `/automations/faq` | **وجود ندارد** | جدید | 07c |
| دستور پرداخت | `?cat=payment` | **وجود ندارد** | جدید | 07c |
| ویزارد پاسخ خودکار ۲ مرحله + پیش‌نمایش گوشی | `/automations/new?kind=auto` | `/app/automations/new` + `AutomationForm` | ناقص (فرم تک‌صفحه‌ای؛ بدون kind، بدون preview گوشی، بدون مودال ۵ نوع) | 07c |
| مودال ایجاد سریع ۵ نوع | هدر Directam | `ShellQuickCreate` (۴ تریگر + سفارشی) | ناقص (بدون مخاطب/پیامک) | 07b |
| مخاطبین + تگ + اکسل | `/contacts` | **وجود ندارد** (فاز ۶ roadmap) | جدید | 07c |
| پیامک کاربر | (مودال خارجی در Directam) | **وجود ندارد** (`/app/sms`) | جدید | 07c |
| خرید اشتراک / تعرفه طبق فالوور | `/pricing` | `/app/billing` (BillingPanel) | ناقص (بدون تب پلن فالوور، کد تخفیف، prorate) | 07c |
| سفارش‌ها با تب وضعیت | `/orders` | **وجود ندارد** (رسید در billing/admin) | جدید | 07c |
| کیف پول | `/wallet` | `/app/wallet` + شارژ ادمین | ناقص (بدون درگاه آنلاین) | 07c + 07d-5 |
| گزارش تعاملات (بازه شمسی) | `/reports` | `/app/logs` | ناقص (لاگ اجرا؛ نه گزارش aggregate بازه‌ای) | 07c |
| اعلان‌ها | زنگ هدر | `InAppNotification` در DB؛ `/app/notifications` نیست | ناقص | 07c |
| راهنما + تیکت | `/help` | `/app/help` (مقالات منتشرشده) | ناقص (بدون تیکت به 07d) | 07c + 07d |
| حساب‌های متصل | منو کاربر | `/app/instagram` | ناقص (مسیر جدا `/settings/accounts` نیست) | 07c |
| امنیت / دستگاه‌ها | منو کاربر | `ShellUserMenu` ۴ آیتم + تنظیمات | ناقص (صفحهٔ تنظیمات؛ بدون مودال ایجاد سریع) | 07b + 07c |
| سفارش‌ها و تراکنش‌ها (منو) | منو کاربر | `/app/billing` جزئی | ناقص | 07c |
| تنظیمات Meta از پنل (DB) | — | `/admin/integrations/meta` | موجود (07a) | — |
| `getMetaConfig()` DB>env | — | `meta-config.ts` | موجود (07a) | — |
| تست اتصال Graph client_credentials | — | `POST .../integrations/meta/test` | موجود (07a) | — |
| مسیر integrations vs راهنما | — | `/admin/integrations/meta` + راهنما `/admin/settings/meta` | موجود (07a) | — |
| داشبورد مدیر | admin dashboard | `/admin` | ناقص (آمار؛ بدون KPI/صف کار CRM) | 07b + 07d |
| فهرست مشتریان + فیلتر + CSV | — | `/admin/users` (جستجوی `q` ساده) | ناقص | 07d |
| پروفایل ۳۶۰ مشتری | — | **وجود ندارد** | جدید | 07d |
| صندوق موارد جدید + badge | — | کارت‌های توجه در داشبورد (`admin-attention`) | ناقص | 07d |
| تیکت پشتیبانی | — | **وجود ندارد** | جدید | 07d |
| وظیفه / یادداشت / تگ CRM | — | **وجود ندارد** | جدید | 07d |
| کد تخفیف | — | **وجود ندارد** | جدید | 07d |
| تأیید کارت‌به‌کارت | — | `/admin/receipts` | موجود (تأیید فیش) | ناقص (برچسب «سفارش» Directam) | 07d |
| اطلاعیه به کاربران | — | `Campaign` / `emitNotification` | ناقص (بدون UI اطلاعیه ادمین یکپارچه) | 07d |
| CMS راهنما (ادمین) | — | `/admin/help` | ناقص (نیاز بررسی عمق CMS) | 07d |
| Shell: سایدبار جمع‌شونده + flyout ریل | Directam | گروه+chevron + flyout ریل (07b اولیه) | ناقص | **07b** |
| ⌘K / Command palette | Directam | `CommandPalette` + ⌘K (ناقص جستجوی CRM) | ناقص | **07b** |
| تم تاریک کامل + screenshot قبل/بعد | — | `next-themes` هست؛ ارتقای 06f محدود | ناقص | **07b** |
| TanStack Table همه لیست‌ها | — | جداول ساده HTML | ناقص | **07b** |
| ابزارهای دیگر دایرکتم (خارجی) | `/profile/tools` | **عمداً نمی‌آوریم** | — | — |
| فالو اجباری | Directam (در UI رقیب) | **ندارد** (مطابق سیاست Meta ممنوع) | سیاست | 07c |

---

## ۵. وضعیت Meta / یکپارچه‌سازی (پیش‌زمینه 07a)

| مورد | وضعیت فعلی |
| --- | --- |
| خواندن `META_*` | `getMetaConfig()` — DB اول، سپس env؛ OAuth/webhook از `gateway` |
| صفحه ادمین | `/admin/integrations/meta` (فرم) + `/admin/settings/meta` (راهنمای 06g) |
| API | `GET/PUT /api/admin/integrations/meta`، generate-token، test Graph؛ سازگاری `GET /api/admin/meta/status` |
| ذخیره secret در DB | `integration_settings` + AES-GCM (ADR-011) |
| کاربر عادی | `/app/instagram` بدون نام env؛ کارت «به‌زودی» / اتصال فقط با HTTPS+OAuth آماده |

---

## ۶. فازبندی بعدی (ارجاع پرامت)

| فاز | محتوا | وابسته به این سند |
| --- | --- | --- |
| **07a** | تنظیمات Meta در DB، APIs، `getMetaConfig` | ردیف‌های Meta در جدول §۴ |
| **07b** | Shell، tokens، screenshots قبل | §۳، §۴ (shell، KPI ظاهری) |
| **07c** | برابری پنل کاربر | اکثر ردیف‌های `/app/*` |
| **07d** | CRM مدیر | ردیف‌های admin CRM |
| **07e** | QA + `qa-routes` + `docs/15-ui-overhaul-07.md` | همه — **انجام‌شده** (`docs/19-07e-phases.md`) |

---

## ۷. تصمیم‌های باز (بدون حدس)

1. **کیف پول:** مدل و migration در 07c؛ شارژ دستی ادمین ADR-022 در 07d-5؛ درگاه ADR-007 باز است.  
2. **مسیر Meta:** آیا `/admin/settings/meta` به `/admin/integrations/meta` منتقل شود با redirect؟ (پرامت 07a پیشنهاد می‌کند.)  
3. **گزارش vs logs:** آیا `/app/reports` جایگزین `/app/logs` شود یا هر دو بمانند؟  
4. **دامنه HTTPS:** تا `APP_URL` بدون https، UI باید هشدار 07a را نشان دهد (staging فعلی HTTP).

این سند با commit فاز ۰ به‌روز می‌شود؛ پس از هر فاز 07a–07e ستون «وضعیت» باید هم‌خوان با کد واقعی اصلاح شود.

---

## ۸. جدول کامل برابری (سایدبار + نوار بالا) — به‌روز 07c-1

وضعیت: **کامل** = رفتار واقعی در mock؛ **ناقص** = UI/مسیر هست ولی با Directam یکی نیست؛ **نیست** = مسیر/منطق ندارد؛ **برنامه** = placeholder صادقانه یا فاز بعد.

### ۸.۱ سایدبار پنل کاربر

| قابلیت Directam | وضعیت ما | کار لازم |
| --- | --- | --- |
| داشبورد | ناقص | ردیف «مسیر سریع» اضافه شد؛ کارت پیج/اشتراک کامل‌تر در 07c-4 |
| اتصال اینستاگرام | ناقص | تکمیل UX 07a موجود |
| **دستورها — همه** | ناقص | 07c-1: تب `cat`؛ فیلتر/کارت کامل در 07c-2 |
| **دستورها — پاسخ خودکار** | کامل (mock) | 07c-1 ویزارد + engine موجود |
| **دستورها — فرم‌ساز** | ناقص (ویزارد + `ruleConfigJson`؛ worker بعدی) | اجرای چندمرحله‌ای در worker |
| **دستورها — ویترین‌ساز** | ناقص (پیکربندی ذخیره؛ ارسال Generic بعدی) | worker + Graph |
| **دستورها — سوالات متداول** | ناقص (ویرایشگر ۴ سوال DB؛ Graph در mock) | انتشار Graph واقعی |
| **دستورها — دستور پرداخت** | ناقص (ویزارد mock) | ADR-018 + worker |
| مخاطبین | کامل (CRUD، تگ، CSV، upsert IGSID از worker) | یوزرنیم پس از رضایت Graph |
| پیامک | ناقص (placeholder) | 07c-2 صفحه داخلی + provider |
| خرید اشتراک | ناقص (تب فالوور + promo + prorate) | درگاه آنلاین |
| سفارش‌ها | کامل (فیش + تب) | برچسب Directam |
| کیف پول | ناقص (ledger + شارژ دستی ادمین) | درگاه آنلاین ADR-007 |
| راهنما | ناقص | 07c-2 تیکت به 07d |
| CTA تمدید/ارتقا (پایین سایدبار) | کامل | لینک `/app/billing` |

### ۸.۲ نوار بالا

| قابلیت Directam | وضعیت ما | کار لازم |
| --- | --- | --- |
| ایجاد سریع — مودال ۵ نوع | کامل (۵ لینک فعال) | polish UX |
| موجودی کیف پول | ناقص (chip هدر + شارژ دستی) | درگاه آنلاین |
| زنگ اعلان | ناقص (زنگ + صفحه مرکز) | polling ساده؛ websocket بعدی |
| منوی کاربر (۴ آیتم) | ناقص | 07c-3 مسیر سفارش/حساب‌ها |
| ⌘K جستجوی سراسری | ناقص (ناوبری + API مخاطب/دستور) | ایندکس پیشرفته‌تر |
| تغییر تم | کامل (07b) | — |

تقسیم فاز: `docs/17-07c-phases.md`.