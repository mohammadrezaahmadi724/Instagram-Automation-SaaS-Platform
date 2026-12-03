# گزارش کارایی directora.ir (۱۴۰۵/۰۹/۱۲)

منبع اندازه‌گیری: Playwright از محیط توسعه به `https://directora.ir` (مسیر Cloudflare؛ دسترسی مستقیم به IP مبدأ در این محیط نبود).

فایل خام: `docs/perf/prod-browser-latest.json`، `docs/perf/local-login-before-browser-latest.json`، `docs/perf/local-login-after-browser-latest.json`، `docs/perf/build-chunks.json`.

## خلاصه تأییدشده

| شاخص | `/` | `/login` | `/signup` |
|------|-----|----------|-----------|
| TTFB سند (میانگین ۲ run) | 391 ms | 364 ms | 314 ms |
| FCP (run۱ / run۲) | ~20184 ms | — | ~20016 ms |
| زمان فرم ورود قابل‌استفاده (`loginFormReadyMs`) | — | **45022 ms** (هر ۲ run) | — |
| خطای کنسول (میانگین) | 2 | 0 | 7 |
| `requestfailed` (میانگین) | 2 | 0 | 7 |

**نتیجه:** HTML سریع می‌رسد؛ کندی مرورگر با **شکست یا تأخیر بارگذاری `_next/static` (JS/CSS/woff2)** هم‌خوان است، نه با TTFB سند.

## خطاهای کنسول صفحهٔ اصلی (دسته‌بندی)

هر ۴ خطای run۱ `/` و ۶–۸ خطای `/signup`: فقط `Failed to load resource: net::ERR_CONNECTION_RESET` روی assetهای همان origin (`_next/static/chunks/*.js|css`، `Vazirmatn*.woff2`). **هیچ خطای اپلیکیشنی (CSP violation، React)** در این capture ثبت نشد.

## مقایسهٔ محلی `/login` (قبل/بعد SSR `initialMethods`)

| مرحله | `loginFormReadyMs` min / max / avg | سناریو |
|--------|-------------------------------------|---------|
| قبل | 201 / 525 / **363** | `http://127.0.0.1:3000`، fetch-only methods |
| بعد | 70 / 379 / **138** | همان Playwright + `readAuthMethods` در سرور |

**تغییر کد:** پاس دادن `publicAuthMethods(await readAuthMethods())` به `LoginForm`؛ fetch در پس‌زمینه باقی است.

**prod:** تا deploy، HTML هنوز «در حال بارگذاری روش‌های ورود…» دارد؛ بهبود محلی روی Cloudflare **اندازه‌گیری نشده**.

## موارد بررسی‌شده در کد (بدون تغییر یا با تغییر عددی)

| # | موضوع | نتیجه |
|---|--------|--------|
| 1 | fetch methods در login | **تأیید** گلوگاه محلی؛ SSR با عدد بهتر (**363→138 ms**) |
| 2 | `Promise.all` در `/` | **اندازه‌گیری نشد** (اسکریپت bench نیاز tsx) — بدون تغییر |
| 3 | `readCspNonce` / dynamic | همهٔ مسیرهای عمومی در build با `ƒ` — **گزارش فقط** |
| 4 | middleware matcher | `_next/static` و پسوند فونت/تصویر از matcher خارج — **بدون تغییر** |
| 5 | chunkها | ~2.4 MB JS کل chunks؛ بزرگ‌ترین تک‌فایل ~452 KB — بهینه‌سازی بدون شواهد کندی محلی **انجام نشد** |
| 6 | Vazirmatn preload | در HTML prod: `preload` + `display:swap` — **بدون تغییر** |
| 7 | اینماد lazy | فقط footer، `loading=lazy` — **اثر روی LCP این capture اندازه‌گیری نشد** |
| 8 | `/signup` → `/login` | **در کد علتی پیدا نشد**؛ capture: `finalUrl` همان `/signup`، شکست asset |
| 9 | منابع خارجی HTML | فقط `/_next/*` و لوگوی داخلی؛ **بدون** font/script third-party به‌جز اینماد در صفحات دیگر |

## Cloudflare / مالک

- `email-decode.min.js` در این capture `/login` در HTML دیده نشد؛ در صفحات با ایمیل plain ممکن است تزریق شود — خاموش‌کردن **Email Address Obfuscation** در Scrape Shield.
- `ERR_CONNECTION_RESET` روی چندین فایل استاتیک هم‌زمان: بررسی **TLS/HTTP2، firewall، rate limit Cloudflare، مسیر ISP** (قم ۳.۴s در check-host).

## ردشده

- «سرور / CPU / event loop مبدأ علت است» — با TTFB ~۰.۳s و شکست static، **رد**.
- «کندی صرفاً به‌خاطر `/api/auth/methods` روی prod» — **رد** (فرم ~۴۵s، API محلی ~۸ms).

## اجرای مجدد

```bash
pnpm --filter @directora/web exec playwright test --config playwright.prod-perf.config.ts
PERF_RUNS=5 PERF_ROUTES=/login pnpm --filter @directora/web exec playwright test --config playwright.local-perf.config.ts
```