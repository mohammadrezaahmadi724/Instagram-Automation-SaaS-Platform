# QA کرال پنل‌ها (فاز 06e)

وضعیت: Accepted برای اجرای محلی و CI  
تاریخ: 1404/09/11

## اجرا

```bash
pnpm test:qa-ui          # اسکن دکمه/لینک جعلی در سورس
pnpm --filter @directora/web test:e2e -- e2e/qa-crawl.spec.ts
PLAYWRIGHT_VISUAL_REVIEW=1 pnpm --filter @directora/web test:e2e -- e2e/visual.spec.ts
```

پیش‌نیاز e2e: `DATABASE_URL`، `REDIS_URL` در `.env`، Docker سرویس‌ها بالا.

## خروجی

- `apps/web/test-results/qa-route-manifest.md` پس از e2e (جدول مسیرها)
- `screenshots-review/` فقط با `PLAYWRIGHT_VISUAL_REVIEW=1` (در gitignore)

## فهرست مسیرها

منبع حقیقت: `apps/web/e2e/qa-routes.ts`. مسیرهای `planned` در کرال e2e رد می‌شوند و در گزارش با ⏳ مشخص می‌شوند (مثلاً `/app/notifications`, `/preferences/[token]`, قالب/رویداد ایمیل ادمین، ویزارد کامل کمپین).

## معیار پذیرش هر صفحه

1. بدون کنترل جعلی (`qa-fake-ui-scan`)
2. axe: بدون serious/critical
3. `dir=rtl` و `lang=fa`
4. بدون اسکرول افقی در ۳۲۰–۱۴۴۰
5. بدون خطای کنسول و بدون ۵xx غیرمنتظره
6. مسیرهای admin برای کاربر عادی: `NoPermissionState`