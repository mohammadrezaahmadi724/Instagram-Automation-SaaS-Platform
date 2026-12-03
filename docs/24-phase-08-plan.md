# فاز ۰۸ — آماده‌سازی عرضه به بازار

**وضعیت سند: فاز ۰۸ بسته شد** (۱۴۰۴/۰۹/۱۳)

مرجع وابستگی‌ها: `docs/05-roadmap.md`، ADR-008، ADR-019، ADR-023.

---

## خلاصهٔ نهایی

| زیرفاز | وضعیت | پنل / مسیر کلیدی |
| --- | --- | --- |
| **08a** پیامک/ایمیل | ✅ | `/admin/messaging/sms`، `smsir`، `ippanel` |
| **08b** هدر/صفحهٔ اصلی | ✅ | `/admin/site/home`، `/admin/site/header` |
| **08c** حمایت از سازنده | ✅ | `/support-us`، `payment.support` |
| **08d** کاربران/CRM | ✅ | `/admin/users`، `/admin/crm/contact-messages` |
| **08e** سئو | ✅ | وبلاگ، sitemap، robots |
| **08f** امنیت حساب | ✅ | TOTP ادمین، Google OAuth، QR backup |
| **08g** اعتماد و صفحات عمومی | ✅ | `site.business`، `site.trust_badges`، `site.footer`، CMS قانونی |

**07b2** خارج از محدوده تا دستور جدا.

---

## 08g — اعتماد الکترونیکی و صفحات عمومی ✅

### کلیدهای `SystemSetting`

- `site.business` — اطلاعات کسب‌وکار (`/admin/settings/business`)
- `site.trust_badges` — اینماد/ساماندهی با `sanitizeTrustBadgeHtml` (`/admin/settings/trust-badges`)
- `site.footer` — لینک‌های فوتر (`/admin/site/footer`)
- `site.about`، `site.refund_policy`، `site.terms`، `site.privacy` — envelope پیش‌نویس/منتشر + پیش‌نمایش `?cms_preview=1` (فقط Super Admin)

### صفحات عمومی

- `/about`، `/contact` (فرم + CRM)، `/pricing`، `/refund-policy`، `/terms`، `/privacy`
- فوتر یکپارچه `SiteProfessionalFooter` + `loadPublicSiteContext`
- `TrustBadgeDisplay` — fallback متن در صورت خطای بارگذاری تصویر اینماد

### امنیت

- CSP: `img-src` و `connect-src` برای `https://trustseal.enamad.ir`؛ در production هدر `Content-Security-Policy` هم‌ارز Report-Only
- تست: `packages/core/test/trust-badge.test.ts`

### تماس

- مدل `ContactMessage`؛ `POST /api/contact` (rate limit + honeypot)
- رویداد `contact.form_submitted` + seed `notificationEventSetting` و قالب ایمیل

### اسکرین‌شات

- `docs/screenshots/08g-after/` (e2e `08g-capture-trust`)

---

## 08f — امنیت حساب ✅

- ADR-023؛ TOTP + Google OAuth؛ QR/client `qrcode`؛ تأیید backup؛ `otpParamName` در ویرایش SMS
- اسکرین‌شات: `docs/screenshots/08f-after/`

---

## اسناد رسمی IPPanel

- [IPPanel Edge Documentation](https://ippanelcom.github.io/Edge-Document/docs/send/)