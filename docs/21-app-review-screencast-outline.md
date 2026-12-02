# پیش‌نویس سناریوی Screencast — App Review (Meta)

وضعیت: **نیازمند تصمیم مالک** (فاز ۲الف/۲ب، دامنه HTTPS)  
این سند فقط فهرست صحنه است؛ ضبط ویدیو در مخزن نیست.

## پیش‌نیاز ضبط

- اپ Meta با Standard/Advanced Access (ADR-006 Proposed).
- `APP_URL` با HTTPS عمومی (ADR-016).
- حساب Professional (Business/Creator) برای دمو.
- حالت **live** یا staging با webhook واقعی (نه فقط mock).

## صحنه‌های پیشنهادی (۵–۸ دقیقه)

1. **ورود OTP** — `/login`، دریافت کد، ورود به `/app`.
2. **اتصال اینستاگرام** — OAuth رسمی، بدون فیلد رمز (SEC-001).
3. **دستور پاسخ خودکار** — ویزارد، کلمات کلیدی، فعال‌سازی.
4. **وب‌هوک واقعی** — کامنت آزمایشی → پاسخ DM در پنجره مجاز (Compliance).
5. **لاگ اجرا** — `/app/logs` موفق.
6. **مخاطب DM** — `/app/contacts` با منبع DM (بدون scraping).
7. **اشتراک** — `/app/billing` کارت‌به‌کارت (ADR-018)، بدون ادعای درگاه آنلاین.
8. **حذف داده / قطع اتصال** — مسیرهای عمومی `data-deletion` و deauthorize (اگر در محیط ضبط فعال است).

## چک قبل از ارسال

- [ ] Privacy Policy و Terms URL عمومی در تنظیمات اپ Meta.
- [ ] Data Deletion callback URL در اپ ثبت شده.
- [ ] screencast بدون Cold DM، اسکرپ، یا فالو اجباری (SEC-015).

## بدهی

- ضبط و آپلود به Meta Developer Console توسط مالک.
- ADR-007 و درگاه آنلاین **خارج** از این بسته تا Accept شود.