# آیین deploy staging (بعد از هر تغییر کد)

این سند برای سرور `91.107.177.219` و مسیر `/opt/directora` است. **`.env` روی سرور commit نمی‌شود.**

## چک‌لیست ثابت (همیشه همین ترتیب)

### روی PC (ویندوز)

```powershell
cd "D:\had va bz1 bz2\bz50Instagram Automation SaaS Platform\Instagram Automation SaaS Platform"
git add -A
git commit -m "..."
git push origin main
```

### روی VPS (Termius / SSH)

```bash
cd /opt/directora
git pull
chmod +x scripts/staging-redeploy.sh
./scripts/staging-redeploy.sh
```

این اسکریپت: `pnpm install`، `db:migrate:deploy`، `pnpm build`، restart worker و web را انجام می‌دهد.

### بعد از deploy

1. `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000/` → باید `200`
2. اگر **ورود / OTP** عوض شد: در مرورگر کوکی‌های `91.107.177.219` را پاک کن یا ناشناس
3. ورود: `http://91.107.177.219:3000/login` (بدون `callback=/admin`؛ اول `/app`)
4. **همان شماره** در فرم و در لاگ OTP (`+989...`)؛ کد فقط برای همان شماره معتبر است
5. ادمین (فقط بعد از یک بار ورود موفق): `pnpm admin:promote -- 09XXXXXXXXX` سپس `/admin`

### اگر OTP سقف خورد

```bash
cd /opt/directora
docker compose exec -T redis redis-cli FLUSHDB
```

---

## CI/CD خودکار

اگر در GitHub Secrets تنظیم شده (`STAGING_HOST`, `STAGING_USER`, `STAGING_SSH_KEY`)، بعد از `push` workflow `deploy-staging` همین کار را می‌کند؛ **باز هم build روی سرور اجرا می‌شود.**

بدون Secrets → فقط دستی `./scripts/staging-redeploy.sh`.

---

## `.env` staging روی سرور (الگو — مقادیر واقعی فقط روی VPS)

فایل کامل: [`.env.staging.example`](../.env.staging.example) در ریشهٔ مخزن.

ورود روی **HTTP + IP** بدون HTTPS:

- `APP_URL` باید `http://91.107.177.219:3000` باشد
- `APP_ENV=development` برای OTP console و کوکی بدون `Secure`
- `AUTH_SECRET` و `ENCRYPTION_KEY` **جدا** باشند بهتر است (هر دو حداقل ۱۶ / ۳۲ بایت)
- `DATABASE_URL` با **همان** `POSTGRES_PASSWORD` داخل `docker compose`

پس از ویرایش `.env`:

```bash
ln -sf /opt/directora/.env /opt/directora/apps/web/.env
./scripts/staging-redeploy.sh
```

---

## عیب‌یابی ورود (حلقهٔ `/login?callback=/app`)

علت معمول: کوکی `Secure` روی `http://` ذخیره نمی‌شود. راه‌حل: `APP_ENV=development` + `APP_URL=http://...` + کد به‌روز (fix در `apps/web/src/auth/http.ts`) + redeploy.

تست: بعد از verify در DevTools → Cookie `directora_session` بدون پرچم Secure.