# فاز 07f — صفحهٔ اصلی

وضعیت: **انجام‌شده**

## محتوا

- ۱۹ بخش با ترتیب ثابت (`packages/core/src/marketing-home.ts`)؛ متن پیش‌فرض اختصاصی دایرکتورا در `home-defaults.ts`.
- CMS: `/admin/site/home` + `PUT /api/admin/site/home` → `system_settings` کلید `site.home`؛ بخش غیرفعال/خالی مخفی.
- تعرفه از پلن‌های `isActive` در DB.
- JSON-LD: Organization، SoftwareApplication، FAQPage در `home-json-ld.tsx`.
- تیتر بدون «۱۰۰٪ رسمی».
- پالت `#056FDF` / `#09C7FF` / `#021739`؛ گرادیان نارنجی فقط تزئینی.

## اسکرین‌شات

```bash
# قبل (یک‌بار، اختیاری)
CAPTURE_07F_BEFORE=1 pnpm --filter @directora/web test:e2e -- e2e/07f-capture-home.spec.ts

# بعد
CAPTURE_07F_AFTER=1 pnpm --filter @directora/web test:e2e -- e2e/07f-capture-home.spec.ts
```

| حالت | مسیر |
| --- | --- |
| قبل | `docs/screenshots/07f-before/` |
| بعد | `docs/screenshots/07f-after/` |

## جدول قبل/بعد

| معیار | قبل | بعد |
| --- | --- | --- |
| تعداد بخش‌های قابل اسکرول | ۴ | ۱۹ + نوار داخلی + FAQ |
| CMS ادمین | ندارد | `/admin/site/home` |
| JSON-LD | ندارد | دارد |
| نوار چسبان بخش‌ها | ندارد | دارد |
| گرادیان برند | جزئی | بخش‌های brand/dark/accent |

## Lighthouse

محلی با Chrome DevTools روی `/` (موبایل) اجرا شود؛ هدف ≥ ۹۰ (بدون تصویر سنگین خارجی).