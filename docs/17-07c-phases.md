# فاز 07c — برابری پنل کاربر (تقسیم زیرمرحله‌ای)

وضعیت: **07c بسته‌شده** (فالوآپ worker + ورودی شمسی گزارش + rule kinds در worker). شارژ کیف از درگاه: بدهی ADR-007.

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
- worker: `resolveRuleOutbound` برای FORM/SHOWCASE/PAYMENT؛ **باقی:** Graph Ice Breaker واقعی، SMS داخلی.

## 07c-3 (انجام‌شده)

- migration کیف پول، پرومو، متای فیش؛ تب پلن فالوور، کد تخفیف `DIRECTAM10`، prorate در quote.
- `/app/orders` (تب وضعیت)، `/app/wallet`، `/app/reports`.
- داشبورد: ردیف «مسیر سریع»؛ هدر کیف پول؛ ظاهر صفحهٔ اصلی و ادمین.
- فالوآپ: `ruleConfigJson.followUp` + صف `messages-outbound`؛ گزارش: `parseJalaliNumeric`؛ شارژ کیف: دستی ADR-022؛ درگاه ADR-007.

## 07c-4 (انجام‌شده)

- زنگ اعلان در هدر + `/app/notifications` + API خواندن/علامت‌گذاری.
- `/app/settings/accounts` و `/app/settings/security`؛ hub تنظیمات.
- کارت اشتراک داشبورد (badge وضعیت/کد پلن)؛ آیکون `notifications` در UI kit.