# Changelog

وضعیت سند: پیش‌نویس فاز ۱ب

تاریخ: 1405/09/04

قالب این فایل Keep a Changelog است.

## [Unreleased]

### Changed

- بازبینی متن قانونی (EN `legal-en-content.ts`، FA `/data-deletion`، `DEFAULT_PRIVACY_PUBLISHED`) برای هم‌خوانی با قطع اتصال پنل، IGNORED، و پاک‌سازی فقط از callback متا؛ assert اضافی در `gateway-oauth.test.ts` برای شکست subscribe.
- فوتر CMS: لینک‌های انگلیسی در پیش‌فرض و `mergeSiteFooter`/`mergeHomeFooter`؛ دکمهٔ «بارگذاری پیش‌فرض کد» در `/admin/site/privacy` برای هم‌سان کردن پیش‌نویس با `DEFAULT_PRIVACY_PUBLISHED` (بدون SQL).

### Added

- ثبت وب‌هوک per-account پس از Instagram OAuth (`subscribed_apps` با `comments,live_comments,messages`) و صفحات قانونی `/en/privacy` و `/en/data-deletion`.
- قالب‌های ایمیل برند دایرکتورا برای ۲۱ رویداد اعلان (۱۹ رویداد SMS به‌اضافهٔ `auth.verify_email` و `auth.password_reset`؛ `auth.otp` عمداً فقط SMS)؛ لایوت مشترک در `packages/messaging/src/email/`؛ ارسال ایمیل در وب و worker برای رویدادهای wired.

### Changed

- پیش‌فرض قالب ایمیل از کد (`defaultEmailTemplates`)؛ seed دیگر `email_templates` نمی‌سازد؛ ردیف DB فقط با `isActive=true` override می‌شود. به‌روزرسانی DB برای قالب لازم نیست—دیپلوی کد کافی است.

### Added

- تأیید موبایل در `/app/settings/security` (API `auth/phone/*`)؛ upsert خودکار `auth.otp` هنگام ذخیره درگاه smsir/ippanel.
- تب درگاه‌های پیامک: حذف با تأیید، تست اتصال پیش از ذخیره (`POST .../test-draft` + رسید امضاشده)، `verifiedAt` پس از ذخیرهٔ موفق.
- پنل مدیر پیامک/ایمیل: ویرایش درگاه SMTP، تست ایمیل روی همان درگاه، فرم نگاشت کد پترن هر رویداد، فیلد خط تبلیغاتی فراز، `normalizeSmsParamName`.
- داشبورد فروش `/admin`: کارت‌ها و نمودار فقط از `PaymentReceipt` (اشتراک جدا از حمایت)، ماه شمسی تهران.

### Changed

- ظاهر: هیرو و کارت‌های لندینگ (گرادیان، hover، reveal)، پنل نمودارهای `/admin` و `/app`؛ بدون dependency جدید.
- UI: لوگوی سایدبار `/admin` وسط‌چین؛ اندازه ۳۶px + متن «دایرکتورا»؛ در حالت جمع‌شده فقط لوگو.

### Fixed

- OTP ورود/ثبت‌نام: `dispatchOtp` بدون fallback متن bulk؛ اولویت `sms_templates` و سپس `otpTemplate` درگاه؛ خطای واقعی SMS.ir در لاگ.
- IPPanel: خطای `meta.message` در HTTP ناموفق؛ OTP با صفر اول به‌صورت رشته؛ SMTP 535/BadCredentials غیرقابل retry.
- تست ایمیل: `lastTestOk` فقط پس از SENT در worker؛ ارسال تست به درگاه انتخاب‌شده نه اولین فعال.
- BullMQ: `jobId` بدون `:` (web + worker: کمپین، notify-sms، follow-up DM)؛ `bullmqEntityJobId` روی `:` خطا می‌دهد؛ `addEmailOutboundJob` مشترک در core؛ شمارش recovery فقط enqueue واقعی.
- ثبت‌نام ایمیل: هندل `P2002` بدون 500؛ پیام مخصوص ثبت‌نام؛ نمایش سیاست طول رمز برای خطای zod.

### Added

- سیستم قالب پیامک خدماتی: کاتالوگ ۲۰ رویداد در `packages/core/src/sms-events.ts`، مدل `SmsTemplate` و migration `20261203180000_sms_templates` (انتقال `otpTemplate` به `auth.otp`)، `dispatchTemplate`/`notifySms`، صف `sms-outbound` در worker، تب «قالب‌ها» در `/admin/messaging/sms`، وضعیت `SKIPPED` برای پیامک.

### Fixed

- OTP: تولید کد در بازهٔ ۱۰۰۰۰۰–۹۹۹۹۹۹؛ پارامترهای پترن چندمتغیره در IPPanel/SMS.ir؛ بدون `sendText` از خط خدماتی برای غیر OTP در production.

### Fixed

- `@directora/core`: کپی `common-passwords.txt` به `dist/data` در build؛ تست مسیر blocklist؛ ثبت‌نام/بازیابی رمز با پیام شفاف اگر فایل روی سرور نباشد.

### Changed

- کارایی: harness Playwright (`docs/perf/`)؛ SSR `initialMethods` در `/login` (محلی 363→138 ms زمان آماده‌شدن فرم).

### Added

- `docs/perf/PERF-REPORT.md`، `directora-prod-perf.spec.ts`، پیکربندی perf محلی/production.

### Added

- فاز 08: سند `docs/24-phase-08-plan.md`؛ آداپتور SMS **IPPanel** (Edge API، پترن OTP با `code` عددی)؛ آداپتور **SMS.ir** (`/v1/send/verify`، پارامتر قالب مثل `Code`)؛ env SMTP Gmail؛ دکمه‌های تست ادمین.
- فاز 08b: CMS `site.header` (منو + CTA)، پیش‌نویس/انتشار و پیش‌نمایش `site.home`؛ پنل `/admin/site/header`.
- فاز 08c: صفحهٔ `/support-us` (کارت‌به‌کارت)، `PaymentReceipt.kind=SUPPORT`، تنظیم `payment.support`، ادغام در `/admin/receipts`.
- فاز 08d: CRM ادمین (`acquisitionChannel`, `SupportContactLog`)، فیلتر/صفحه‌بندی کاربران، جزئیات کاربر، تعدیل روز اشتراک با audit، CSV با فیلترها، فیش یکجا با `kind`/تاریخ؛ مسیر production رسید حمایت؛ backfill لینک حمایت در هدر CMS.
- اصلاح 08b–08d: لینک «حمایت از سازنده» در DB/رندر، تومان/شمسی/فارسی‌سازی UI، CSV تماس پشتیبانی، صفحهٔ کاربران فشرده، EmptyStateهای CRM.
- فاز 08e: وبلاگ/لندینگ CMS، sitemap/robots، metadataBase و JSON-LD، صفحه‌بندی فشرده ادمین.
- فاز 08f (ADR-023): TOTP اجباری Super Admin، Google OAuth PKCE، `UserOAuthAccount`/`UserTotpBackupCode`، APIهای `/api/auth/totp/*` و `/api/auth/google/*`، پنل `otpParamName` پیامک؛ اسکرین‌شات `docs/screenshots/08f-after/`.
- اصلاح 08f: QR تصویری TOTP (`qrcode`)، تأیید ذخیرهٔ کدهای بازیابی (کپی/دانلود txt)، ویرایش `otpParamName` درگاه SMS.
- فاز 08g (بسته): CMS ادمین about/refund/terms/privacy/footer، `publicSite` روی terms/privacy، CSP production برای enamad، fallback نماد، seed `contact.form_submitted`.

### Changed

- فونت: `JetBrains Mono` فقط در `/admin` و `/design`؛ preload تنها `Vazirmatn` (swap، unicode-range فارسی/لاتین)؛ حذف `@font-face` تکراری از `globals.css`؛ مقدار `unicode-range` به‌صورت literal برای `next/font`.
- آپلود رسید حمایت: نام فایل تصادفی، `chmod` پوشه/فایل، resolve امن مسیر؛ مستند بکاپ پوشهٔ آپلود در ritual استیجینگ.

### Fixed

- فونت: `Vazirmatn-variable.woff2` بدون براکت در نام فایل؛ `variable` + `className` روی `html`/`body`؛ preload فونت؛ enamad `loading=lazy`/`decoding=async`.
- CSP: nonce در middleware + `strict-dynamic`؛ JSON-LD/تم با nonce؛ production بدون `report-uri`؛ staging/e2e فقط Report-Only؛ رفع سیل گزارش `/api/csp-report` روی لندینگ.
- لندینگ `/`: گرادیان‌های ملایم با توکن‌های تم (`--gradient-brand`، ink/blue/cyan/orange) روشن/تاریک.
- e2e 08g: retake اسکرین‌شات TOTP/footer، `promotePhoneToSuperAdmin` با `withTotp: false`، اصلاح `phoneE164` در capture trust.
- ادمین کاربران: برچسب فیلترها، صفحه‌بندی فشرده یک‌بار (بدون دوبل DataTable).
- فاز 07f: حذف `content-visibility` / `home-below-fold` از لندینگ؛ اسکرول `primeFullPagePaint` و assert `#features` در capture؛ اسکرین‌شات‌های `07f-after` به‌روز.

### Added

- فاز 07f: اصلاح ناوبری موبایل، فوتر پیش‌فرض غنی، mockup بخش‌ها، تعرفه و Lighthouse موبایل ≥۹۰.
- فاز 09a: تست `wallet-security.integration.test.ts` (RBAC شارژ ادمین + tenant کیف)؛ Audit شارژ در `admin-wallet-credit`؛ `docs/20-phase-09-checklist.md`؛ پیش‌نویس screencast `docs/21-app-review-screencast-outline.md`.
- فاز 07e: بسته‌سازی QA پرامت ۰۷، `docs/19-07e-phases.md`، به‌روز جدول تست `docs/15-ui-overhaul-07.md`.
- فاز 07d-5: ADR-022 شارژ دستی کیف ادمین، API gateway status، تست `admin-wallet-credit.integration.test.ts`.
- migration: enum `wallet_ledger_direction` هم‌راستا با Prisma.
- فاز 07d-4: ADR-021 یادداشت CRM ادمین، فیلتر اشتراک کاربران، e2e مخاطب/Ice Breaker.
- ADR-020 و migration `instagram_igsid`؛ upsert مخاطب از webhook worker؛ تست integration.
- Ice Breaker: sync Graph `messenger_profile` (mock/live) پس از ذخیرهٔ UI.
- فاز 07d-2: export CSV کاربران ادمین (`/api/admin/users/export`).
- worker: اجرای FORM/SHOWCASE/PAYMENT از `ruleConfigJson`، فالوآپ DM در صف `messages-outbound`، worker outbound.
- گزارش تعاملات: ورودی تاریخ شمسی (`parseJalaliNumeric`)؛ زنگ اعلان: polling ۶۰ث با focus.
- پکیج instagram: `resolveRuleOutbound`، `genericMessageBody`، تست `rule-outbound.test.ts`.
- فاز 07d-1: پنل ادمین کدهای تخفیف (`/admin/promo-codes`، API admin promo)، تست integration اعلان و پرومو.
- فاز 07c-4: مرکز اعلان in-app، زنگ هدر، مسیرهای settings/accounts و settings/security، تقویت کارت اشتراک داشبورد.
- فاز 07c-3: کیف پول و ledger، پروموکد، prorate در checkout، صفحات orders/wallet/reports، تب تعرفه فالوور و کد تخفیف در billing، ردیف آموزش داشبورد، chip کیف در هدر، به‌روزرسانی ظاهری لندینگ و داشبورد ادمین.
- فاز 07c-2: مخاطبین (`WorkspaceContact`، API، صفحهٔ `/app/contacts`)، Ice Breaker تا ۴ سوال، ویزاردهای form/showcase/payment، جستجوی ⌘K روی مخاطب/دستور، `contacts.integration.test.ts`، `commandSearchFetcher` در پنل.
- فاز 07c-1: ویزارد دو مرحله‌ای پاسخ خودکار با پیش‌نمایش گوشی، مودال ایجاد سریع ۵ نوع، منوی سایدبار مطابق Directam، تب `?cat=`، migration `automation_rule_kind`، `docs/16` §۸، `docs/17-07c-phases.md`، اسکرین‌شات `07c-before`/`07c-after`، e2e `07c-auto-wizard.spec.ts`.

### Fixed

- export `Prisma` از `@directora/db` برای بیلد Next/Turbopack؛ `prisma generate` در `e2e-server` قبل از build.
- e2e `instagram.spec.ts`: تأیید ذخیره Ice Breaker با `waitForResponse` و مقدار فیلد (بدون وابستگی به toast).
- بستن 07b: پاکسازی `07-before` (۲۴ PNG مرجع)، rename Meta در `07-after`، overflow افقی `/app` @768، اتصال Redis در integration، حذف `07-before-screenshots.spec.ts`، ترتیب non-concurrent vitest integration، جلوگیری از regen تصادفی `07-capture-parity` در e2e کامل.

### Added

- فاز 07b (تکمیل): پالت `#056FDF`/`#09C7FF`/`#021739`، KPI/sparkline، `AdminUsersDataTable` و `AdminReceiptsDataTable`، منوی کاربر (۳ آیتم + تم)، اسکرین‌شات `07-before`/`07-after`، جدول `docs/15-ui-overhaul-07.md`، cache `.next/cache` در CI e2e، `mockInstagramToolsEnabled()` برای staging e2e با `next start`.
- فاز 07b (شروع): گروه جمع‌شونده در سایدبار، flyout ریل آیکون، Command Palette (⌘K)، لوگو در shell، `e2e/07-before-screenshots.spec.ts`، `docs/15-ui-overhaul-07.md`.
- فاز 07b: elevation/radius کارت، StatCard با آیکون گرادیان، `PageHeader` داشبوردها، منوی کاربر ۴ آیتمی، e2e `shell-command-palette.spec.ts`.
- فاز 07b: `ShellQuickCreate` در هدر پنل کاربر، `?trigger=` برای `/app/automations/new`، تریگر `LIVE_COMMENT` در فرم، بهبود `e2e/login.ts`.
- رفع حلقهٔ ریدایرست `/login` بعد از `clear-session` (query `session=cleared`)؛ ورود e2e از API OTP.
- e2e: `next build`+`start` پیش‌فرض (`E2E_USE_PROD_SERVER`)، `APP_ENV=staging`، env جدا برای worker؛ `shell-command-palette.spec.ts` **pass**.
- فاز 07-0: سیاههٔ مسیرهای `app`/`admin`، جدول شکاف برابری Directam در `docs/16-directam-parity-gap.md` (بدون کد ویژگی).
- فاز 07a: مدل `IntegrationSetting`، `getMetaConfig()` (اولویت DB بر env)، APIهای `/api/admin/integrations/meta`، صفحهٔ `/admin/integrations/meta`، اتصال OAuth/webhook به config مرکزی، UX `/app/instagram` بدون نام env.
- تست‌های integration برای GET/PUT تنظیمات Meta (بدون نشت secret، رمزنگاری DB، اولویت DB در webhook verify، 403 غیرادمین).
- پایداری `instagram.integration.test.ts`: پاک‌سازی `IntegrationSetting`، `ENCRYPTION_KEY` ثابت integration، `senderId` یکتا.

### Added

- فاز 06-0: دکمهٔ «خروج از حساب» در سایدبار و منوی کاربر (پنل کاربر و مدیر)، CSRF روی `POST /api/auth/logout`، `logout-all` و مدیریت نشست‌ها در `/app/settings`.
- `GET /api/auth/csrf`، `GET/DELETE /api/auth/sessions` و job روزانهٔ `session.purge` در worker برای پاک‌سازی نشست‌های قدیمی.
- `sidebarFooter` در `AppShell`، هدر `Cache-Control: no-store` برای `/app` و `/admin`، و `BfcacheGuard` برای جلوگیری از بازگشت پنل بعد از خروج.
- تست‌های `csrf`/`http`، `scripts/deploy-infra.test.mjs` (logrotate `copytruncate` و `chown directora`).
- فاز 06a: ورود/ثبت‌نام ایمیل+رمز (argon2id)، `auth.methods` در SystemSetting، جداول `AuthToken`/`AuditLog`، APIهای password و verify ایمیل، پنل ادمین روش‌های ورود و `/admin/audit`.
- `pnpm admin:set-password` و `pnpm admin:reset-auth-methods`؛ AuditLog روی عملیات حساس ادمین (فیش، پلن، کاربر، تنظیمات، اشتراک، auth.methods).
- فاز 06b (MVP): پکیج `@directora/messaging`، جداول `SmsProviderConfig`/`SmsMessage`، adapter کاوه‌نگار و HTTP عمومی، dispatch OTP از DB با fallback و لاگ بدون کد، پنل `/admin/messaging/sms` و لاگ.
- فاز 06c (MVP): صف `email-outbound` در worker، adapterهای SMTP/console، جداول ایمیل/قالب/رویداد/اعلان درون‌برنامه، `emitNotification`، پنل `/admin/messaging/email` و لاگ؛ اتصال تأیید ایمیل، بازیابی رمز و تأیید فیش به ارسال ایمیل.
- فاز 06d (MVP): `ConsentRecord`، `Segment`/`Campaign`، `SmsOptOut`، worker `campaign-dispatch`، رضایت در ثبت‌نام، لغو با `/unsubscribe/[token]`، پنل `/admin/marketing/*`، `sms-length` و پنجرهٔ ارسال پیامک.
- فاز 06g: پنل `/admin/settings/meta` (وضعیت env بدون secret، URLهای کپی، توکن تصادفی در مرورگر، تست GET webhook)، APIهای `GET /api/admin/meta/status` و `POST /api/admin/meta/test-webhook-verify`، کارت اتصال Meta در داشبورد مدیر، پیام کاربرپسند در `/app/instagram` و لینک راهنما فقط برای Super Admin سمت سرور.
- فاز 06f: رجیستری `Icon`/`lucide`، سایدبار با آیکون واقعی و پوستهٔ admin سرمه‌ای، `StatCard` با روند/sparkline، نمودارهای داده‌واقعی (`recharts` + `dashboard-analytics`)، چک‌لیست onboarding، تصویرسازی EmptyState، `e2e/visual.spec.ts` و پوشهٔ `screenshots-review/`.
- فاز 06e: `e2e/qa-crawl.spec.ts` و `qa-routes.ts`، کمک‌تابع axe/RTL/شبکه، `scripts/qa-fake-ui-scan.mjs`، `docs/14-qa-panel-crawl.md`، `pnpm test:qa-ui`.

### Fixed

- فاز 06e (crawl): `/app` — فیلد Prisma `emailVerifiedAt` به‌جای `emailVerified`؛ a11y لینک ثبت‌نام و فوتر ادمین؛ `aria-label` روی progressbar؛ `<select>` بدون prop غیرمجاز `invalid`؛ `overflow-x-clip` در `AppShell`؛ پایدارسازی axe بعد از ناوبری.

### Fixed

- `scripts/install-systemd.sh`: مالکیت `DIRECTORA_HOME` برای کاربر `directora` (نوشتن اپ در home).
- `deploy/logrotate/directora`: `copytruncate` به‌جای `systemctl reload`.

### Added

- `docs/12-staging-vps-runflare.md` برای انتخاب Ubuntu 24.04 و پلن staging آلمان.
- `scripts/staging-redeploy.sh` برای pull/build/restart روی VPS staging.
- Workflow `deploy-staging.yml` و `scripts/clear-otp-redis.sh` برای CI/CD و OTP روی staging.
- `docs/13-staging-deploy-ritual.md` و `.env.staging.example` برای آیین ثابت deploy و env staging.

### Fixed

- build بدون Postgres: پنل `/admin` با `force-dynamic` و خطای اتصال DB در `adminStats` دیگر prerender را نمی‌شکند.
- OTP staging: با `APP_ENV=development`، `SMS_PROVIDER=console` و `next start`؛ آزاد شدن قفل ۶۰ثانیه‌ای بعد از خطای ارسال SMS.
- لاگ `verifyOtp` در `APP_ENV=development` برای عیب‌یابی ورود روی VPS.
- سقف OTP روی staging (`APP_ENV=development`): ۱۰۰ درخواست در ساعت به‌جای ۵.
- کوکی نشست بدون `Secure` وقتی `APP_URL` با `http://` است (ورود روی IP بدون HTTPS).
- فرم ورود: بعد از verify، `window.location.assign` به‌جای `router.push` تا کوکی قبل از middleware اعمال شود.
- `docs/13-staging-deploy-ritual.md`: راه‌اندازی اضطراری web و حل تعارض `git pull` روی اسکریپت redeploy.
- OTP: بدون reverse proxy، سقف IP روی `local` اعمال نمی‌شود (رفع «سقف درخواست این شبکه» روی VPS).
- صفحهٔ اصلی: خطای DB دیگر کل `/` را down نمی‌کند (پلن خالی نشان داده می‌شود).
- `staging-redeploy.sh`: چک `REPLACE_*` در `.env`؛ executable در git؛ ritual برای P1000، Permission denied و `git pull`.
- `scripts/staging-db-check.sh` برای تست رمز Postgres بدون `psql` روی VPS؛ اصلاح `pnpm db:seed` در ritual.
- `docs/14-staging-vps-handoff.md` برای تحویل عیب‌یابی VPS به ناظر/اپراتور.
- پرامپت ۰۵ staging: `APP_ENV=staging`، systemd، `preflight.sh`، `backup-db.sh`، `deploy/Caddyfile`، deploy پس از CI.

### Fixed

- پرامپت ۰۵b: `preflight-db` داخل `packages/db`، bind `DIRECTORA_BIND_HOST`، home `/var/lib/directora`، build با user `directora`، OTP log در staging، preflight job در CI.

## [0.6.0-mvp] - 1405/09/06

### Added

- صفحهٔ معرفی، حریم خصوصی، شرایط، حذف داده و تماس.
- پرداخت کارت‌به‌کارت با ثبت فیش و تأیید دستی Super Admin.
- پنل `/admin` برای فیش، پلن، کاربر، راهنما و تنظیمات غیرمحرمانه.
- مرکز راهنما در `/app/help` و چک‌لیست `docs/11-launch-checklist.md`.

## [0.5.0-phase2b] - 1405/09/06

### Added

- کلاینت رسمی Instagram API، تأیید امضای webhook و تطبیق دستور.
- OAuth، callbackهای deauthorize و حذف داده، گیرندهٔ webhook و شبیه‌ساز dev.
- پردازش صف `instagram.webhook` و تمدید توکن long-lived.
- صفحه و API حساب، دستور، گزارش و آمار داشبورد.
- تست واحد، integration و e2e برای همین مسیر.

## [0.4.0-phase2a] - 1405/09/06

### Changed

- تست بصری Playwright فقط با baseline لینوکس یا `UPDATE_SNAPSHOTS=1` روی لینوکس اجرا می‌شود.
- ADR-009 و ADR-011 Accepted شدند. مبلغ به‌صورت ریال صحیح Accepted شد.
- اسکیمای MVP، seed چهار پلن، و هلپر AES-256-GCM اضافه شد.
- ورود با OTP موبایل، نشست سمت سرور، تعویض Workspace و RBAC اضافه شد.
- صفحه‌های `/login` و پنل `/app` به داده‌ی واقعی وصل شدند.
- تست واحد، integration و e2e برای ورود و پنل اضافه شد.

## [0.3.0-phase1c] - 1405/09/04

### Added

- پوسته‌ی راست‌چین با sidebar، topbar، breadcrumb و page header.
- کامپوننت‌های باقی‌مانده‌ی سیستم طراحی، فونت JetBrains Mono و کاتالوگ `/design`.
- workflow گیت‌هاب برای verify، integration و e2e.

## [0.2.1-phase1b-fix] - 1405/09/04

### Fixed

- پورت‌های Postgres و Redis دایرکتورا روی `55432` و `56379` قابل تنظیم شدند تا با سرویس‌های دیگر ماشین تداخل نکنند.
- بارگذاری `.env` ریشه با `process.loadEnvFile` جایگزین پارسر دست‌ساز شد. CSP گزارش‌فقط کامل‌تر شد و `/api/health?deep=1` وضعیت db و redis را جدا برمی‌گرداند.
- کلاس‌های `packages/ui` با `@source` وارد Tailwind شدند. تست integration فقط با `RUN_INTEGRATION=1` اجرا می‌شود و در غیر این صورت با پیام صریح skip می‌شود. روی ویندوز، runner دستور را یک‌رشته‌ای با shell اجرا می‌کند تا `spawn` روی `pnpm.cmd` با `EINVAL` شکست نخورد.

## [0.2.0-phase1b] - 1405/09/04

### Added

- اسکلت monorepo با `apps/web`، `apps/worker` و پکیج‌های `@directora/ui`، `@directora/core`، `@directora/db`، `@directora/instagram` و `@directora/config`.
- `docs/10-database.md` برای schema اولیه و طرح RLS.
- صفحه‌ی نمایش سیستم طراحی، `GET /api/health`، و worker با صف واقعی `system`.

### Changed

- پالت `Iris` با پالت لوگوی دایرکتورا (`blue`، `cyan`، `ink`، `orange`، `amber`) جایگزین شد. توکن‌های تم تیره و `--border-input` در `docs/09-design-system.md` ثبت شد.
- `ADR-014` به نام برند محدود و `Accepted` شد: دایرکتورا / Directora. دامنه به `ADR-016` با وضعیت `Proposed` منتقل شد.
- `ADR-017` نسخه‌های پین‌شده‌ی اسکلت را با وضعیت `Accepted` ثبت کرد.
- نام موقت محصول در سندهای جاری به «دایرکتورا» تغییر کرد.
- `QUEUE_DRIVER` از `.env.example` حذف شد، چون ADR-003 صف را روی BullMQ ثابت کرده است.

### Fixed

- تاریخ اشتباه سندهای فاز ۱الف به `1405/09/04` برگشت.
- دو بند تکراری درباره‌ی Root در بخش `Fixed` نسخه‌ی ۱الف یکی شد.

## [0.1.0-phase1a] - 1405/09/04

### Added

- `docs/09-design-system.md`: سیستم طراحی Iris/Ink، توکن‌ها، کنتراست، کامپوننت‌ها و چک‌لیست کیفیت UI.
- `.gitattributes`: قفل کردن انتهای خط LF برای فایل‌های متنی.
- `ADR-015`: پشته‌ی UI و سیستم طراحی، با وضعیت `Accepted`.

### Changed

- `.cursor/rules/00-project-core.mdc`: مسیر Root به مخزن فعلی اصلاح شد و قانون پوشه‌ی والد جای قانون قبلی را گرفت.
- `.cursor/rules/06-ui-ux.mdc`: بازنویسی قانون‌های اجباری UI، RTL و توکن‌ها. globها برای `apps/web` و `packages/ui` هستند که در 01b ساخته می‌شوند.
- `README.md`: وضعیت فاز ۱الف، درخت Root جدید، و خلاصه‌ی Stack پذیرفته‌شده.
- `docs/00-project-overview.md`: وضعیت فاز ۱الف و لینک سیستم طراحی.
- `docs/01-product-scope.md`: تعریف MVP، Handover/Conversation Routing، و یادداشت توصیه‌ی ورود.
- `docs/03-instagram-api-constraints.md`: مدل توکن Instagram Login بدون refresh token جدا.
- `docs/04-architecture-decisions.md`: پذیرش ADR-001، ADR-002، ADR-003 و ADR-012، تاریخ شمسی، و توصیه‌های ATLAS روی ADRهای باز.
- `docs/05-roadmap.md`: فاز ۰ انجام‌شده، تقسیم فاز ۱ و فاز ۲، و به‌روزرسانی Kanban.
- `docs/06-security-requirements.md`: رمزنگاری و تمدید توکن long-lived، بدون refresh token جدا.
- `docs/07-ui-ux-principles.md`: ارجاع پالت، فونت و توکن‌ها به سیستم طراحی.
- `docs/08-glossary.md`: تعریف `IGSID` و مدخل‌های طراحی و Conversation Routing.
- `.gitignore`: الگوهای Next.js، TypeScript و ابزار تست.

### Fixed

- مسیر Root در قانون پروژه و README با محل واقعی مخزن یکی شد. پوشه‌ی والد فقط نگه‌دارنده است و جزو مخزن نیست.
- تاریخ ADRها به تقویم شمسی، با معادل میلادی، یکدست شد.

## [0.0.1-phase0] - 1405/09/04

### Added

- `.cursor/rules/00-project-core.mdc`
- `.cursor/rules/01-instagram-api-compliance.mdc`
- `.cursor/rules/02-no-fake-ui-and-testability.mdc`
- `.cursor/rules/03-security.mdc`
- `.cursor/rules/04-architecture-and-adr.mdc`
- `.cursor/rules/05-workflow-and-reporting.mdc`
- `.cursor/rules/06-ui-ux.mdc`
- `docs/00-project-overview.md`
- `docs/01-product-scope.md`
- `docs/02-competitor-research-directam.md`
- `docs/03-instagram-api-constraints.md`
- `docs/04-architecture-decisions.md`
- `docs/05-roadmap.md`
- `docs/06-security-requirements.md`
- `docs/07-ui-ux-principles.md`
- `docs/08-glossary.md`
- `.env.example`
- `.gitignore`
- `README.md`
- `CHANGELOG.md`
- No application code; stack not selected (ADR-000)
