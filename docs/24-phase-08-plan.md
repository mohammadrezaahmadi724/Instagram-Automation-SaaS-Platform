# فاز ۰۸ — آماده‌سازی عرضه به بازار

وضعیت سند: **قدم ۰ + 08a پیاده‌سازی اولیه** (۱۴۰۴/۰۹/۱۲)

مرجع وابستگی‌ها: `docs/05-roadmap.md`، ADR-008 (پیشنهادی SMS)، ADR-019 (`@directora/messaging`)، ADR-007 (درگاه — Proposed).

---

## خلاصهٔ قدم ۰ (وضعیت فعلی کد)

| زیرفاز | هست | نیست / ناقص | فایل‌های کلیدی |
| --- | --- | --- | --- |
| **08a** پیامک/ایمیل | پکیج `@directora/messaging`، درگاه DB رمزشده، پنل `/admin/messaging/sms` و `email`، تست ادمین، OTP از `dispatchOtp`، SMTP adapter | **08a این نوبت:** آداپتور **IPPanel**، env SMTP Gmail، برچسب دکمه‌های تست | `packages/messaging/*`، `apps/web/src/messaging/*`، `apps/web/app/admin/messaging/*` |
| **08b** هدر/صفحهٔ اصلی | CMS `site.home` + **`site.header`**، پیش‌نویس/انتشار، پیش‌نمایش `/?cms_preview=1`، پنل‌های `/admin/site/home` و `/admin/site/header` | — (این نوبت) | `marketing-header.ts`, `site-cms-envelope.ts`, `shell.tsx` |
| **08c** حمایت از سازنده | `/support-us`، `PaymentReceipt.kind=SUPPORT`، تنظیم `payment.support`، ادغام `/admin/receipts` | — (این نوبت) | `support/*`, `app/support-us/*` |
| **08d** کاربران/مشترکین | `/admin/users` جستجو، export CSV، یادداشت داخلی (ADR-021)، `/admin/receipts`، کیف ADR-022 | فیلتر پلن/انقضا/تعداد پیج؛ **تغییر روز اشتراک** با audit؛ کانال جذب؛ تاریخچهٔ پشتیبانی؛ فیش حمایت یکجا | `admin/users/*`, `admin/receipts/*` |
| **08e** سئو | metadata صفحهٔ اصلی، JSON-LD FAQ در `home-json-ld.tsx` | وبلاگ CMS، `sitemap.xml`/`robots.txt`، `metadataBase` ثابت production، لندینگ هر قابلیت | `app/page.tsx` |
| **08f** امنیت حساب ✅ | OTP پیامکی، TOTP ادمین، Google OAuth | — | `auth/totp*`, `auth/google*` |

---

## 08a — پیامک و ایمیل

### وضعیت پس از این نوبت

| نیاز | وضعیت |
| --- | --- |
| آداپتور IPPanel Edge (`pattern` + `webservice`) | **پیاده** — `packages/messaging/src/adapters/ippanel.ts` |
| آداپتور SMS.ir Verify + bulk | **پیاده** — `packages/messaging/src/adapters/smsir.ts`؛ `POST /v1/send/verify`، `POST /v1/send/bulk` — [sms.ir/rest-api](https://sms.ir/rest-api/) |
| OTP با پترن؛ متغیر `code` **عدد** | **پیاده** در `sendPattern` |
| API/پترن فقط ادمین (DB رمزشده) یا env | `SmsProviderConfig.credentialsEnc`؛ env: `SMS_PROVIDER=ippanel`, `SMS_API_KEY`, `SMS_SENDER`, `SMS_OTP_TEMPLATE` |
| بدون لاگ secret | `sanitizeSmsErrorMessage`، لاگ فقط `maskPhoneE164` در audit تست |
| دکمه «ارسال پیامک تست» | `POST /api/admin/sms/providers/[id]/test` + UI |
| SMTP Gmail از env | `EMAIL_PROVIDER=smtp`، `SMTP_*`؛ fallback پس از درگاه‌های DB |
| دکمه «ارسال ایمیل تست» | `POST /api/admin/email/providers/[id]/test` + UI |
| لینک‌های ایمیل از `APP_URL` | `email-auth.ts` (`actionUrl`)； تست ادمین از `resolvePublicAppUrl` |

### مدل داده (موجود)

- `SmsProviderConfig`, `SmsMessage` — `packages/db/prisma/schema.prisma`
- `EmailProviderConfig`, `EmailMessage`, `EmailTemplate`, `NotificationEventSetting`

### مسیرها

| نوع | مسیر |
| --- | --- |
| Admin UI | `/admin/messaging/sms`, `/admin/messaging/email`, لاگ‌ها |
| API | `/api/admin/sms/providers`, `.../[id]/test`؛ `/api/admin/email/providers`, `.../[id]/test` |
| OTP کاربر | `/api/auth/otp/request` → `sendOtpThroughDispatcher` |

### تست‌ها

| لایه | فایل / دستور |
| --- | --- |
| Unit | `packages/messaging/test/ippanel.test.ts`، `packages/messaging/test/smsir.test.ts` |
| Integration | `auth.integration.test.ts`, `notifications.integration.test.ts` (console SMS) |
| E2E | `qa-routes` — مسیرهای messaging `implemented` |
| دستی | درگاه IPPanel واقعی + پترن تأییدشده؛ Gmail App Password |

### ریسک‌ها

- پترن IPPanel باید متغیر `code` از نوع **integer** داشته باشد؛ نام الگوی کاوه‌نگار با «کد پترن» IPPanel اشتباه گرفته نشود.
- بدون Redis/DB تست ادمین 503 می‌دهد.
- Gmail: محدودیت نرخ و الزام App Password.

### env (نام‌ها)

`SMS_PROVIDER`, `SMS_API_KEY`, `SMS_SENDER`, `SMS_OTP_TEMPLATE`, `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `EMAIL_FROM_NAME`, `EMAIL_REPLY_TO`, `APP_URL`, `ENCRYPTION_KEY`, `ENCRYPTION_KEY_ID`

---

## 08b — مدیریت هدر و صفحهٔ اصلی

### هست

- `SystemSetting` کلید `site.home` — متن ۱۲ بخش، پرومو، برند، همراه، خبر، فوتر، شناور (`packages/core` types، `apps/web/app/admin/site/home`)
- رندر: `home-landing.tsx`, `MarketingShell`, `HOME_PUBLIC_NAV_LINKS` ثابت

### تصمیم محصول (تأیید مالک)

- منو و CTA هدر در کلید جدا **`site.header`** (نه داخل `site.home`، نه جدول جدید)؛ همان envelope پیش‌نویس/انتشار و پیش‌نمایش CMS.

### پیاده‌سازی ۰۸b (این نوبت)

- کلید **`site.header`** در `SystemSetting` با envelope `draft` / `published`
- پنل `/admin/site/header` — منو (ترتیب، فعال، موبایل) + CTA ورود
- `site.home` — پیش‌نویس/انتشار، `sectionOrder`، `imageUrl` per section، `/?cms_preview=1` برای Super Admin
- اسکرین‌شات: `docs/screenshots/08b-after/`

### معماری نهایی (هم‌راستا با تصمیم)

- کلید جدا **`site.header`** در `SystemSetting` با envelope `draft` / `published` (مشابه `site.home`)
- API: `GET/PATCH /api/admin/site/header` و `POST /api/admin/site/header/publish`
- UI: پنل `/admin/site/header` (نه تب داخل home)
- پیش‌نمایش: `/?cms_preview=1` برای Super Admin
- تست: `site-header.integration.test.ts`، e2e `08b-capture-site-cms`

### ریسک

- شکستن لندینگ 07f؛ نیاز به migration دادهٔ پیش‌فرض از `home-defaults.ts`

---

## 08c — صفحهٔ `/support-us`

### پیاده‌سازی ۰۸c (این نوبت)

- عمومی: `/support-us` + `/support-us/thanks`؛ فقط کارت‌به‌کارت (بدون ادعای درگاه آنلاین)
- تنظیمات: `payment.support` در `/admin/settings` (کارت، مبالغ پیشنهادی، مبلغ دلخواه)
- `POST /api/support/contributions` (multipart، rate limit Redis، آپلود رسید محلی تا ADR-010)
- `PaymentReceipt` با `kind=SUPPORT`؛ تأیید/رد در `/admin/receipts` کنار اشتراک
- اسکرین‌شات: `docs/screenshots/08c-after/`

### نیست (قبل از 08c)

### تصمیم محصول (تأیید مالک)

- رسید حمایت از همان **`PaymentReceipt`** با **`kind = SUPPORT`** (Prisma migration در شروع 08c اگر فیلد نبود)؛ لیست ادمین یکجا در 08d.

### مدل داده پیشنهادی

- `SystemSetting` `payment.support` (شماره کارت، نام، مبالغ پیشنهادی)
- `PaymentReceipt` + `kind` (`SUBSCRIPTION` / `SUPPORT` / …) به‌جای جدول جدا

### مسیرها

- عمومی: `/support-us` (فرم + تشکر)
- ادمین: `/admin/support` یا ادغام در `/admin/receipts` با `kind=SUPPORT`
- API: `POST /api/support/contributions`، `GET/PATCH /api/admin/support/contributions`

### تست‌ها

- integration: RBAC، آپلود رسید (ADR-010 storage)، audit approve
- e2e: guest flow بدون درگاه آنلاین

### ریسک

- migration `kind` روی `PaymentReceipt` باید با receipt اشتراک موجود سازگار باشد

---

## 08d — مدیریت پیشرفتهٔ کاربران ✅ (۱۴۰۵/۰۹/۱۲)

### هست

- `User`, `Subscription`, `WorkspaceInstagramAccount`, `PaymentReceipt`
- `/admin/users` + `GET /api/admin/users/export` (فیلترهای فعال)
- `admin_internal_note`, audit کیف (ADR-022)
- فیلتر پلن، وضعیت اشتراک (فعال/منقضی/آزمایشی/بدون)، تاریخ پایان، کانال جذب، حداقل پیج؛ صفحه‌بندی و جستجو
- `/admin/users/[id]`: پلن، تاریخچه اشتراک/فیش، پیج‌ها، کانال جذب، تماس پشتیبانی، ±روز اشتراک با تأیید و audit
- `/admin/receipts`: فیلتر `kind` و تاریخ؛ لیست یکجا اشتراک + حمایت
- migration: `User.acquisitionChannel`, `SupportContactLog`
- `SUPPORT_RECEIPT_UPLOAD_DIR` (production پیش‌فرض `/var/lib/directora/uploads/support-receipts`)؛ بکاپ در `docs/13-staging-deploy-ritual.md`
- backfill لینک حمایت در هدر CMS + هشدار در پنل اگر منتشر نشده

### نیست

- (موارد 08d در این فاز بسته شد)

### پیشنهاد

- migration: `User.acquisitionChannel`, `SupportContactLog`
- API: گسترش query `GET /api/admin/users`؛ `POST /api/admin/users/[id]/subscription-adjust`
- UI: فیلتر DataTable؛ دیالوگ تمدید/کاهش روز
- تست: `admin-crm.integration.test.ts` گسترش؛ tenant leak test

### ریسک

- تغییر اشتراک بدون audit ممنوع (قوانین 03-security)

---

## 08e — سئو ✅ (۱۴۰۵/۰۹/۱۲)

### هست

- `metadataBase`، canonical، Open Graph؛ JSON-LD سازمان/وب‌سایت/مقاله/breadcrumb
- `app/sitemap.ts`, `app/robots.ts` (staging + `SEO_ALLOW_INDEX`)
- وبلاگ CMS و `/blog`؛ لندینگ `/features/[slug]`؛ seed فقط پیش‌نویس
- `sanitizeRichHtml`؛ تست `seo.integration.test.ts`

### نیست

- ویرایشگر WYSIWYG (فعلاً HTML در textarea)

### ریسک

- بازبینی انسانی HTML قبل از انتشار الزامی است

---

## 08f — امنیت حساب ✅ (۱۴۰۴/۰۹/۱۲)

### پیاده‌سازی

- ADR-023 Accepted؛ migration `20261203160000_auth_security_08f`
- TOTP RFC 6238 در `@directora/core`؛ secret رمزشده؛ ۱۰ کد بازیابی هش‌شده؛ API setup/confirm/verify/disable
- Super Admin: تا فعال‌سازی/تأیید فقط `/admin/security/totp`؛ `Session.totpVerifiedAt`
- Google OAuth: PKCE + nonce؛ env `GOOGLE_*`؛ toggle `auth.methods.googleOAuth`
- کاربر عادی: `/app/settings/security` (اختیاری)
- پنل SMS: `settingsJson.otpParamName` (پیش‌فرض `Code` / `code`)
- تست: `totp.test.ts`، `auth-totp.integration.test.ts`، `auth-google.integration.test.ts`؛ e2e `08f-capture-auth`

### ریسک

- قفل ادمین بدون backup code — UI کدهای بازیابی را یک‌بار نمایش می‌دهد

---

## ترتیب پیشنهادی اجرا

1. **08a** ✅ (این نوبت)
2. **08b** — CMS ناوبری (وابسته 07f)
3. **08d** — عملیات روزانه ادمین
4. **08c** — درآمد حمایت (بدون ADR-007)
5. **08e** — سئو و محتوا
6. **08f** — TOTP + Google (تصمیم ADR)

**07b2** خارج از محدودهٔ فاز ۰۸ تا دستور جدا.

---

## اسناد رسمی IPPanel

- Edge API: [IPPanel Edge Documentation](https://ippanelcom.github.io/Edge-Document/docs/send/) — `POST https://edge.ippanel.com/v1/api/send`، `sending_type: pattern`، `params.code` عدد.