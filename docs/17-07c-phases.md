# فاز 07c — برابری پنل کاربر (تقسیم زیرمرحله‌ای)

وضعیت: **07c-1 و 07c-2 انجام‌شده** (commit محلی در انتظار)؛ 07c-3 تا 07c-4 برنامه

## 07c-1 (انجام‌شده در این commit)

- جدول شکاف کامل در `docs/16-directam-parity-gap.md` (§۸).
- منوی سایدبار مطابق Directam (گروه دستورها با ۶ زیرآیتم، مخاطبین، پیامک، مالی، CTA تمدید).
- مودال «ایجاد سریع» پنج‌گانه (فعال: پاسخ خودکار، FAQ اطلاعاتی؛ بقیه بدون دکمهٔ بی‌اثر).
- ویزارد دو مرحله‌ای پاسخ خودکار + پیش‌نمایش گوشی + محدودیت‌های Meta + فالو اجباری غیرفعال.
- تب‌های `?cat=` روی فهرست دستورها؛ migration `automation_rule_kind`.
- صفحات placeholder صادقانه برای مخاطبین/پیامک/سفارش/کیف (بدون UI جعلی).
- اسکرین‌شات‌های `docs/screenshots/07c-before|after`.

## 07c-2 (انجام‌شده)

- migration `contacts_ice_breakers`، API مخاطبین (CRUD، import/export)، `/app/contacts` با جدول واقعی.
- ویزاردهای `kind=form|showcase|payment` + `ruleConfigJson`؛ مودال ایجاد سریع پنج‌گانه فعال.
- Ice Breaker تا ۴ سوال (`/app/automations/faq` + `PUT /api/instagram/ice-breakers`).
- Command Palette: `GET /api/panel/search` برای مخاطب و دستور.
- تست integration: `contacts.integration.test.ts` (tenant leak).
- **باقی برای 07c-3+:** worker اجرای FORM/SHOWCASE/PAYMENT، Graph Ice Breaker واقعی، SMS داخلی.

## 07c-3 (برنامه)

- خرید اشتراک: طبقه فالوور، کد تخفیف، prorate.
- سفارش‌ها با تب وضعیت؛ کیف پول + migration.
- گزارش تعاملات بازه‌ای شمسی؛ `/app/reports`.
- پیگیری فالوآپ داخل پنجره ۲۴س در worker.

## 07c-4 (برنامه)

- اعلان‌های هدر؛ `/app/notifications`.
- حساب‌های متصل و امنیت دستگاه‌ها در مسیرهای جدا.
- تکمیل داشبورد Directam (کارت پیج/اشتراک، ردیف آموزش).