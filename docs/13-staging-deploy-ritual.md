# آیین deploy staging (مسیر رسمی)

سرور: `91.107.177.219`، مسیر `/opt/directora`. **`.env` commit نمی‌شود.**

وضعیت را ATLAS روی سرور نگه می‌دارد؛ روی سرور فایل track‌شده ویرایش نکن.

## پیش‌نیاز یک‌بار (روی VPS — توسط ATLAS)

1. Docker: `docker compose up -d` (Postgres `55432`، Redis `56379` روی loopback)
2. `.env` تمیز: هر کلید **یک خط**، بدون `REPLACE_*`، بدون `.env~` / `.env.save`
3. `DATABASE_URL` و `POSTGRES_PASSWORD` با رمز **volume** (نه placeholder)
4. systemd: `sudo bash scripts/install-systemd.sh` (مالکیت `DIRECTORA_HOME` = `directora`، logrotate با `copytruncate`) سپس `systemctl start directora-web directora-worker`
5. **انجام‌نشده تا ADR-016:** Caddy/HTTPS — فایل `deploy/Caddyfile` آماده است، اجرا نشود

### GitHub Actions (اختیاری)

Secrets: `STAGING_HOST`, `STAGING_USER`, `STAGING_SSH_KEY`  
Deploy فقط بعد از سبز شدن workflow `ci` روی `main` (`deploy-staging.yml`).

## مسیر deploy (همیشه همین)

### PC

```powershell
git add -A
git commit -m "..."
git push origin main
```

### VPS

```bash
cd /opt/directora
git pull origin main
bash scripts/staging-redeploy.sh
```

اسکریپت: `preflight` → `git merge --ff-only` → install → migrate → build → `systemctl restart`

**ممنوع بدون تأیید Mamal:** `git reset --hard`, `compose down -v`, `migrate reset`

| خطا | کار |
|-----|-----|
| `preflight: REPLACE_*` | ویرایش `.env` |
| `duplicate keys` | یک خط per key |
| `P1000` | `DATABASE_URL` با رمز volume |
| `systemd units missing` | `install-systemd.sh` |

## تست رمز Postgres از host

```bash
docker run --rm --network host -e PGPASSWORD="$POSTGRES_PASSWORD" postgres:18-alpine \
  psql -h 127.0.0.1 -p 55432 -U directora -d directora -c 'select 1'
```

**نه** `docker compose exec postgres psql` برای احراز هویت — داخل کانتینر `trust` است.

یا: `bash scripts/staging-db-check.sh`

## پس از deploy

```bash
curl -s -o /dev/null -w "health %{http_code}\n" http://127.0.0.1:3000/api/health
tail -n 40 /var/log/directora/web.log
```

- **هدر سایت:** پس از بالا آمدن web، اولین درخواست هدر/صفحهٔ اصلی به‌صورت idempotent لینک «حمایت از سازنده» (`/support-us`) را در `site.header` (published و draft) اصلاح می‌کند؛ seed اجباری نیست.

### رسیدهای حمایت (`SUPPORT_RECEIPT_UPLOAD_DIR`)

- **Production پیش‌فرض:** `/var/lib/directora/uploads/support-receipts` (خارج از `/opt/directora` تا با redeploy پاک نشود).
- یک‌بار روی VPS (کاربر سرویس `directora`):

```bash
sudo mkdir -p /var/lib/directora/uploads/support-receipts
sudo chown directora:directora /var/lib/directora/uploads
sudo chmod 700 /var/lib/directora/uploads /var/lib/directora/uploads/support-receipts
```

- در `.env` اختیاری: `SUPPORT_RECEIPT_UPLOAD_DIR=/var/lib/directora/uploads/support-receipts`
- **بکاپ:** این پوشه جزو بکاپ دوره‌ای سرور باشد (همراه Postgres). بازیابی بدون آن، تصاویر رسید حمایت در ادمین در دسترس نیست.
- دسترسی: فقط API ادمین (`GET /api/admin/receipts/[id]/image`)؛ نام فایل تصادفی (UUID).

ورود: `http://91.107.177.219:3000/login` — `APP_ENV=staging`، `SMS_PROVIDER=console` → خط OTP در `/var/log/directora/web.log` (با کد؛ در `APP_ENV=production` هرگز).

Build با کاربر `directora` (`staging-redeploy.sh`). اگر git شکایت کرد: `git config --global --add safe.directory /opt/directora` (در `install-systemd.sh` برای user `directora` تنظیم می‌شود).

bind وب: `DIRECTORA_BIND_HOST=0.0.0.0` تا پشت IP؛ پس از Caddy → `127.0.0.1` در `.env`.

## اسکریپت‌های اضطراری احراز هویت (روی سرور با `.env` واقعی)

```bash
pnpm admin:set-password user@example.com 'NewSecurePassword10!'
pnpm admin:reset-auth-methods
```

فقط از shell امن روی VPS اجرا شود؛ رمز را در history نگذارید.

## بکاپ

```bash
# cron نمونه: 0 3 * * * cd /opt/directora && bash scripts/backup-db.sh
```

Restore (staging، DB موقت):

```bash
gunzip -c /var/backups/directora/directora-XXXX.sql.gz | docker compose exec -T postgres psql -U directora directora
```

## پروفایل env

- `APP_ENV=staging` — console SMS و OTP test helper مجاز؛ کوکی `Secure` از **پروتکل `APP_URL`** (https → Secure)
- `APP_ENV=production` — `SMS_PROVIDER=console` ممنوع

الگو: [`.env.staging.example`](../.env.staging.example)

## نقشهٔ اسناد

| سند | نقش |
|-----|-----|
| این فایل | deploy عملیاتی |
| [docs/12-staging-vps-runflare.md](12-staging-vps-runflare.md) | انتخاب VPS و وضعیت زیرساخت |
| [docs/14-staging-vps-handoff.md](14-staging-vps-handoff.md) | آرشیو handoff اولیه — مرجع تاریخی |