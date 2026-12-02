# بازطراحی UI — پرامت ۰۷ (فاز 07b)

وضعیت: **در حال انجام** (بعد از `07-before`)  
تاریخ شروع: ۱۴۰۴/۰۹/۱۲

## اجرای اسکرین‌شات قبل

```bash
CAPTURE_07_BEFORE=1 pnpm --filter @directora/web test:e2e -- e2e/07-before-screenshots.spec.ts
```

خروجی: `docs/screenshots/07-before/` + `INDEX.md`

## جدول قبل/بعد (پس از تکمیل 07b)

| صفحه | before | after | سه تغییر بصری |
| --- | --- | --- | --- |
| `/app` | `07-before/user-app-desktop-light.png` | (بعداً) | سایدبار گروه‌بندی + ⌘K؛ KPI (بدهی)؛ … |
| … | … | … | … |

## پیشرفت 07b (این commit)

- گروه‌های جمع‌شونده با chevron در سایدبار (ذخیره در `localStorage`)
- ریل آیکون: flyout پر منوی هر گروه (Popover)
- Command Palette (`cmdk`) با میانبر Ctrl/⌘+K + e2e
- لوگو در بالای سایدبار (`ShellBrand`)
- `--elevation-md`، کارت `rounded-xl`، StatCard با دایرهٔ گرادیان آیکون
- `PageHeader` در `/app` و `/admin`
- منوی کاربر: ۴ آیتم پرامت + نام / @پیج
- هدر پنل کاربر: **ایجاد سریع** (۴ تریگر API + لینک فرم کامل) → `/app/automations/new?trigger=…`
- تریگر `LIVE_COMMENT` در فرم دستور
- e2e ورود: OTP از API (`page.request`)، رفع حلقهٔ middleware/`clear-session`، `NEXT_PUBLIC_DISABLE_BFCACHE_GUARD` در Playwright
- e2e palette: **pass** با `next start` + `APP_ENV=staging` (جزئیات در `docs/14-qa-panel-crawl.md`)

**باقی‌مانده برای پذیرش کامل 07b:** KPI بیشتر، جداول بیشتر به DataTable، انیمیشن `motion`، جستجوی CRM در palette، `07-after`، جدول قبل/بعد کامل.