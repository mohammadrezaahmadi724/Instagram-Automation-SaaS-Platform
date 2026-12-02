# QA کرال پنل‌ها (فاز 06e)

وضعیت: Accepted برای اجرای محلی و CI  
تاریخ: 1404/09/11

## اجرا

Playwright به‌طور پیش‌فرض `next build` + `next start` را از طریق `scripts/e2e-server.mjs` اجرا می‌کند (`E2E_USE_PROD_SERVER=1`). برای `next dev`: `E2E_USE_PROD_SERVER=0`.

```bash
pnpm test:qa-ui          # اسکن دکمه/لینک جعلی در سورس
pnpm --filter @directora/web test:e2e -- e2e/qa-crawl.spec.ts
pnpm --filter @directora/web test:e2e -- e2e/shell-command-palette.spec.ts
PLAYWRIGHT_VISUAL_REVIEW=1 pnpm --filter @directora/web test:e2e -- e2e/visual.spec.ts
CAPTURE_07_BEFORE=1 pnpm --filter @directora/web test:e2e -- e2e/07-capture-parity.spec.ts
CAPTURE_07_AFTER=1 pnpm --filter @directora/web test:e2e -- e2e/07-capture-parity.spec.ts
```

پیش‌نیاز e2e: `DATABASE_URL`، `REDIS_URL` در `.env`، Docker سرویس‌ها بالا.

CI: هر اجرای e2e `next build` دارد؛ کش `apps/web/.next/cache` با کلید `pnpm-lock.yaml` + سورس `apps/web` (و `packages/ui`/`core`).

Staging e2e: `APP_ENV=staging` + `OTP_TEST_HELPER=1` ابزار mock اینستاگرام را با `next start` نگه می‌دارد (`mockInstagramToolsEnabled`). جزئیات OAuth در `docs/15-ui-overhaul-07.md`.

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