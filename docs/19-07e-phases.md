# فاز 07e — QA و بسته‌سازی پرامت ۰۷

وضعیت: **انجام‌شده**  
تاریخ: ۱۴۰۴/۰۹/۱۲ (۲۰۲۶-۱۲-۰۲)

## محتوا

- هم‌خوانی `apps/web/e2e/qa-routes.ts` با مسیرهای پیاده‌شده 07c–07d (شامل `/app/wallet`, `/admin/promo-codes`).
- به‌روزرسانی `docs/15-ui-overhaul-07.md` (جدول تست و e2e-server).
- اصلاح `packages/db/src/index.ts` و `prisma generate` در `scripts/e2e-server.mjs` برای بیلد e2e.
- تثبیت `instagram.spec.ts` (Ice Breaker با `waitForResponse`، نه toast).

## دستورهای تأیید (محلی)

| دستور | انتظار |
| --- | --- |
| `pnpm typecheck` | pass |
| `pnpm test:integration` | pass (شامل admin-wallet-credit، admin-crm، promo، …) |
| `pnpm test:e2e` | pass — ۱۱ passed، ۳ skipped (parity capture / visual review اختیاری) |
| `pnpm db:migrate:deploy` | شامل `wallet_ledger_direction_enum` |

## خروجی crawl

پس از `qa-crawl.spec.ts` فایل `apps/web/test-results/qa-route-manifest.md` ساخته می‌شود (commit نمی‌شود).

## بعد از 07

- درگاه آنلاین: **ADR-007** (Proposed).
- فاز ۹: چک‌لیست `docs/20-phase-09-checklist.md`؛ screencast `docs/21-app-review-screencast-outline.md`.