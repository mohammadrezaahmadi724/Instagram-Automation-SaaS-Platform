# بازطراحی UI — پرامت ۰۷ (فاز 07b)

وضعیت: **تکمیل‌شده (آمادهٔ پذیرش ناظر)**  
تاریخ: ۱۴۰۴/۰۹/۱۲

## اسکرین‌شات

| پوشه | تعداد PNG | یادداشت |
| --- | ---: | --- |
| `docs/screenshots/07-before/` | ۲۴ (مرجع از commit `a3302e4`) + فایل‌های اضافی از اجرای e2e قدیمی | قبل از 07b |
| `docs/screenshots/07-after/` | ۲۴ | بعد از 07b + `INDEX.md` |

```bash
# قبل (یک‌بار از worktree a3302e4 — انجام شد)
CAPTURE_07_BEFORE=1 pnpm --filter @directora/web test:e2e -- e2e/07-capture-parity.spec.ts

# بعد
CAPTURE_07_AFTER=1 pnpm --filter @directora/web test:e2e -- e2e/07-capture-parity.spec.ts
```

`/app/contacts`: **N/A** (فاز ۶؛ بدون UI جعلی).

Meta قبل: `/admin/settings/meta` — بعد: `/admin/integrations/meta`.

## جدول قبل/بعد

| صفحه | before | after | تغییر بصری (یک خط) |
| --- | --- | --- | --- |
| `/app` | [user-app-desktop-light.png](screenshots/07-before/user-app-desktop-light.png) | [user-app-desktop-light.png](screenshots/07-after/user-app-desktop-light.png) | KPI با آیکن رنگی/sparkline، `PageHeader`، عرض `max-w-7xl`، نمودار ۳۰ روز |
| `/app/instagram` | [user-app_instagram-desktop-light.png](screenshots/07-before/user-app_instagram-desktop-light.png) | [user-app_instagram-desktop-light.png](screenshots/07-after/user-app_instagram-desktop-light.png) | پالت برند + shell جدید؛ ابزار mock فقط با `mockInstagramToolsEnabled()` |
| `/app/automations` | [user-app_automations-desktop-light.png](screenshots/07-before/user-app_automations-desktop-light.png) | [user-app_automations-desktop-light.png](screenshots/07-after/user-app_automations-desktop-light.png) | سایدبار گروه‌بندی، ⌘K، ایجاد سریع |
| `/admin` | [admin-admin-desktop-light.png](screenshots/07-before/admin-admin-desktop-light.png) | [admin-admin-desktop-light.png](screenshots/07-after/admin-admin-desktop-light.png) | KPI با `iconTone`، کارت Meta → integrations |
| `/admin/users` | [admin-admin_users-desktop-light.png](screenshots/07-before/admin-admin_users-desktop-light.png) | [admin-admin_users-desktop-light.png](screenshots/07-after/admin-admin_users-desktop-light.png) | DataTable سرور: جستجو، صفحه‌بندی، skeleton |
| `/admin/integrations/meta` (بعد) | [admin-admin_settings_meta-desktop-light.png](screenshots/07-before/admin-admin_settings_meta-desktop-light.png) | [admin-admin_settings_meta-desktop-light.png](screenshots/07-after/admin-admin_settings_meta-desktop-light.png) | پنل یکپارچه‌سازی 07a + shell 07b (نام فایل legacy؛ مسیر واقعی بعد integrations) |
| `/admin/receipts` (سفارش‌ها) | — | — | جدول مشترک `AdminReceiptsDataTable` — در کرال 06e به‌عنوان `/admin/receipts` |

## e2e: `APP_ENV=staging` و OAuth اینستاگرام (mock)

- سرور e2e: `NODE_ENV=production` + `APP_ENV=staging` + `INSTAGRAM_API_MODE=mock` + `OTP_TEST_HELPER=1` (`scripts/e2e-server.mjs`, `playwright.config.ts`).
- **OAuth زنده** (`GET /api/instagram/oauth/start` → Meta): اگر `META_APP_ID` تنظیم باشد URL واقعی ساخته می‌شود؛ در e2e معمولاً بدون جریان مرورگر Meta تست نمی‌شود.
- **mock panel tools**: با `mockInstagramToolsEnabled()` (staging + mock + OTP helper) مسیرهای `/api/dev/instagram/*` و دکمهٔ «اتصال پیج آزمایشی» فعال می‌مانند حتی با `next start` — برخلاف gate قبلی فقط `NODE_ENV !== 'production'`.
- Worker جدا: `NODE_ENV=development` + mock (طبق README worker).

## CI

- job `e2e`: cache برای `apps/web/.next/cache` با کلید `pnpm-lock.yaml` + سورس `apps/web` (و پکیج‌های UI/core) در `.github/workflows/ci.yml`.

## تست‌ها (آخرین اجرای محلی)

| دستور | نتیجه |
| --- | --- |
| `pnpm typecheck` | pass |
| `pnpm lint` | pass |
| `pnpm test:integration` | **fail** — `auth.integration.test.ts` با 503 روی `POST /api/auth/otp/request` (Redis آماده در vitest) |
| `pnpm test:qa-ui` | pass |
| `pnpm --filter @directora/web test:e2e` | ۱۳/۱۴ pass در آخرین محوره (فقط **fail**: `qa-crawl` overflow افقی `/app` در viewport 768px) |

## login e2e

- `loginViaUi` — فقط `auth.spec` (فرم لاگین).
- `loginWithOtp` — بقیهٔ specها (API).