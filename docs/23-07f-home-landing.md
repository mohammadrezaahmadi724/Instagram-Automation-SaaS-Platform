# فاز 07f — صفحهٔ اصلی

وضعیت: **انجام‌شده** (اصلاح ترتیب پرامت ۰۷ و CMS گسترده)

## ترتیب ۱۹ بلوک (۳.۵ب.۲ پرامت ۰۷)

| # | بخش پرامت ۰۷ | وضعیت فعلی |
| --- | --- | --- |
| 1 | نوار پرومو (CMS) | `MarketingShell` + `cms.promo` — خالی = مخفی |
| 2 | هدر چسبان | `MarketingShell` |
| 3 | Hero دو ستونه | `#hero` + mockup کارت محصول |
| 4 | شش کارت مسئله | `#pain_points` + `PAIN_POINT_CARDS` |
| 5 | کاروسل برند (CMS) | `#brands` + `cms.brands` — خالی = مخفی |
| 6 | چطور کار می‌کند + ویدیو | `#how_it_works` + placeholder ویدیو / `mediaUrl` |
| 7 | چرا ما | `#why_us` + illustration آیکونی |
| 8 | شش کارت قابلیت | `#features` + آیکن و گلوله |
| 9 | بنر CTA مشاوره | `#consult_cta` |
| 10 | مراحل فعال‌سازی | `#activation_steps` |
| 11 | کارت دوره آزمایشی | `#trial_card` |
| 12 | تعرفه | `#pricing` — **فقط یک بلوک** + پلن‌های فعال DB |
| 13 | برای چه کسانی | `#for_whom` |
| 14 | همراهان (CMS) | `#partners` — خالی = مخفی |
| 15 | ساخته‌شده برای کسب‌وکار ایرانی | `#iran_business` |
| 16 | FAQ آکاردئون | `#faq` — ادغام با لینک پشتیبانی |
| 17 | اخبار (CMS) | `#news` — خالی = مخفی |
| 18 | فوتر غنی | ستون‌های CMS؛ شبکهٔ اجتماعی فقط اگر پر شده |
| 19 | دکمه‌های شناور | `HomeFloatingActions` + بازگشت به بالا |

## CMS

- مسیر: `/admin/site/home` (فقط Super Admin)
- کلید: `site.home` در `SystemSetting`
- فیلدها: پرومو، برندها، همراهان، اخبار، فوتر، شناور + متن ۱۲ بخش

## اسکرین‌شات

```bash
pnpm --filter @directora/web exec playwright test e2e/07f-capture-home.spec.ts
# یا CAPTURE_07F_BEFORE=1 برای پوشه before
```

| حالت | مسیر |
| --- | --- |
| بعد | `docs/screenshots/07f-after/` (دسکتاپ/موبایل × روشن/تیره) |

## Lighthouse (موبایل، محلی production از e2e-server)

دستور: `pnpm dlx lighthouse http://127.0.0.1:3000/ --form-factor=mobile --chrome-flags="--headless=new"`

| دسته | نمره (اجرای ۲۰۲۵-۱۲-۰۲) |
| --- | --- |
| Performance | **۸۹** (اجرای performance-only) / ۷۶ (همهٔ دسته‌ها، بار سرد) |
| Accessibility | ۱۰۰ |
| Best practices | ۹۶ |
| SEO | ۹۲ |

هدف عملکردی پرامت: Performance موبایل ≥ ۹۰ — **هنوز در برخی اجراها ۱ واحد زیر هدف**؛ بهینه‌سازی LCP/سبکی بعدی پیشنهاد می‌شود.

## قبل/بعد (خلاصه)

| معیار | قبل (۴ بخش) | بعد |
| --- | --- | --- |
| بلوک صفحه | ۴ | ۱۹ |
| mockup / آیکن | جزئی | Hero، ۶+۶ کارت، ویدیو، illustration |
| CMS | فقط متن بخش | پرومو، برند، همراه، خبر، فوتر |
| تعرفه | احتمال تکرار | یک `#pricing` |