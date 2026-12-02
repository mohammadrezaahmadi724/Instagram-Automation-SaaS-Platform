# فاز ۹ — چک‌لیست QA و امنیت

وضعیت: **در حال انجام**  
مرجع الزام: `docs/06-security-requirements.md`

| شناسه | موضوع | پوشش فعلی | تست خودکار |
| --- | --- | --- | --- |
| SEC-001 | بدون رمز اینستاگرام | OAuth فقط | بازبینی دستی schema/UI |
| SEC-002 | رمزنگاری توکن | AES-GCM + ADR-011 | `meta.integration.test.ts` |
| SEC-003 | تمدید توکن | job/worker (بدهی هشدار انقضا) | جزئی |
| SEC-004 | امضای webhook | worker | `instagram.integration.test.ts` |
| SEC-005 | Idempotency webhook | worker | `instagram.integration.test.ts` |
| SEC-006 | Data Deletion | مسیر عمومی | e2e guest crawl |
| SEC-007 | Deauthorize | callback | integration محدود |
| SEC-008 | RBAC | سرور روی APIها | `meta`, `promo`, `admin-*`, `wallet-security` |
| SEC-009 | جداسازی tenant | `workspace_id` | `contacts`, `notifications`, `wallet-security` |
| SEC-010 | Audit Log | عملیات حساس | بازبینی + receipt approve |
| SEC-011 | Secrets | env | CI + `.env.example` |
| SEC-012 | احراز هویت | OTP rate limit, CSRF | `auth.integration.test.ts` |
| SEC-013 | OWASP پایه | zod/Prisma | پراکنده |
| SEC-014 | حریم خصوصی | TODO نگهداری | — |
| SEC-015 | انطباق Meta | قوانین cursor | کد + worker rate limit |

## 09a (انجام‌شده)

- `wallet-security.integration.test.ts`: SEC-008/009 برای کیف و شارژ ادمین.
- `admin-wallet-credit.integration.test.ts`: Audit `wallet.admin_credit`.
- پیش‌نویس screencast: `docs/21-app-review-screencast-outline.md`.

## 09b (باقی‌مانده — نیازمند مالک / فاز ۲)

- ضبط screencast و ارسال App Review.
- SEC-003 هشدار انقضای توکن در UI.
- SEC-014 سیاست نگهداری داده.
- ADR-007 درگاه آنلاین.
- `pnpm verify` قبل از tag نسخه (در CI انجام می‌شود).

## دستورات حداقلی قبل از App Review

```bash
pnpm test:integration
pnpm test:e2e
pnpm test:qa-ui
```