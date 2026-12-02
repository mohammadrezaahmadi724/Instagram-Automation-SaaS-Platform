# فاز 07d — CRM و ابزارهای ادمین

## 07d-1 (انجام‌شده)

- صفحهٔ `/admin/promo-codes` و API `GET/POST /api/admin/promo-codes`، `PUT .../[id]` برای فعال/غیرفعال.
- آیتم منوی ادمین «کدهای تخفیف».
- تست integration: `promo.integration.test.ts`، `notifications.integration.test.ts`.

## 07d-2 (انجام‌شده)

- `GET /api/admin/users/export` و دکمهٔ «خروجی CSV» در `/admin/users`.
- تست `admin-export.integration.test.ts`.

## 07d-3 (انجام‌شده)

- ADR-020: فیلد `instagramIgsid` روی `WorkspaceContact`، upsert DM در worker.
- Ice Breaker: `setIceBreakers` / `clearIceBreakers` در `@directora/instagram`؛ sync پس از `PUT` در mock/live.

## 07d-4 (انجام‌شده)

- ADR-021: `admin_internal_note` روی User؛ ویرایش از `/admin/users`؛ Audit Log.
- فیلتر اشتراک (`sub=TRIAL|ACTIVE|NONE`) در لیست کاربران ادمین.
- تست `admin-crm.integration.test.ts`؛ e2e مخاطب DM + Ice Breaker در `instagram.spec.ts`.

## 07d-5 (انجام‌شده — بدون درگاه آنلاین)

- ADR-022: شارژ دستی کیف توسط Super Admin (`POST /api/admin/wallet/credit`، ledger اتمیک، Audit).
- UI: دیالوگ «شارژ کیف» در `/admin/users`.
- `GET /api/wallet/gateway`: شفاف‌سازی `onlineTopUpAvailable: false` تا ADR-007.
- تست: `admin-wallet-credit.integration.test.ts`.

## بسته‌سازی 07d

- فاز 07d (بدون درگاه آنلاین) تکمیل است؛ e2e مخاطب/Ice Breaker: `instagram.spec.ts`.
- QA نهایی پرامت ۰۷: `docs/19-07e-phases.md`.

## بعدی

- درگاه آنلاین کیف پول (ADR-007 Accepted لازم).
- داشبورد CRM گسترده‌تر (پایپ‌لاین V2).