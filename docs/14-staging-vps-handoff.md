# Handoff: VPS staging Directora — آرشیو اولیه

> **مسیر عملیاتی فعلی:** [docs/13-staging-deploy-ritual.md](13-staging-deploy-ritual.md). این سند فقط تاریخچهٔ عیب‌یابی اولیه (P1000، nohup) است.

برای ناظر / Grok / اپراتور با دسترسی SSH. زبان گزارش فارسی؛ شناسه‌ها انگلیسی.

## ۱. هدف

بالا آوردن **Instagram Automation SaaS (دایرکتورا)** روی staging آلمان برای تست OTP، `/app`، بعداً `/admin` و اتصال Meta.

## ۲. سرور

| مورد | مقدار |
|------|--------|
| IP | `91.107.177.219` |
| URL فعلی | `http://91.107.177.219:3000` (بدون HTTPS، بدون دامنه) |
| OS | Ubuntu 24.04.5 LTS, aarch64 |
| ارائه‌دهنده | Runflare / Hetzner (پلن ~CAX11، 4GB RAM) |
| کاربر SSH | `root` (فعلاً با password؛ کلید deploy برای GitHub Actions هنوز کامل نشده) |
| مسیر پروژه | `/opt/directora` |
| Git remote | `https://github.com/mohammadrezaahmadi724/Instagram-Automation-SaaS-Platform` |
| commit روی سرور (آخرین مشاهده) | `3d5e92f` (قدیمی‌تر از فیکس‌های لوکال روی PC) |

## ۳. معماری روی VPS

```
docker compose (127.0.0.1)
  postgres:55432  (user directora, db directora)
  redis:56379

nohup: pnpm exec next start -H 0.0.0.0 -p 3000  → /tmp/directora-web.log
nohup: pnpm --filter @directora/worker start     → /tmp/directora-worker.log

.env فقط در /opt/directora/.env (در git نیست)
symlink: apps/web/.env → ../../../.env
```

## ۴. علت ریشه‌ای فعلی (P1000)

**رمز واقعی Postgres volume:** `dev_only_change_me` (تأیید شده):

```bash
docker run --rm --network host -e PGPASSWORD=dev_only_change_me postgres:18-alpine \
  psql -h 127.0.0.1 -p 55432 -U directora -d directora -c 'select 1'
# → 1
```

**فایل `/opt/directora/.env` هنوز placeholder دارد:**

```env
DATABASE_URL=postgresql://directora:REPLACE_SAME_PASSWORD@127.0.0.1:55432/directora
```

Prisma از **همان فایل** می‌خواند (`packages/db/prisma.config.ts` → `../../.env`).

`set -a && source .env` **فایل را عوض نمی‌کند** — اگر `DATABASE_URL` داخل فایل اشتباه باشد، migrate/seed همچنان P1000 می‌دهند.

### فیکس فوری (قبل از هر redeploy)

```bash
nano /opt/directora/.env
```

```env
POSTGRES_PASSWORD=dev_only_change_me
DATABASE_URL=postgresql://directora:dev_only_change_me@127.0.0.1:55432/directora
```

حذف همهٔ `REPLACE_*` برای `AUTH_SECRET`, `ENCRYPTION_KEY`, ...

```bash
cd /opt/directora
grep REPLACE .env || echo "no placeholders"
set -a && source .env && set +a
pnpm db:migrate:deploy
pnpm db:seed
bash scripts/staging-redeploy.sh
```

یک‌خطی جایگزین (فقط اگر مطمئن از رمز):

```bash
sed -i 's|REPLACE_SAME_PASSWORD|dev_only_change_me|g' /opt/directora/.env
sed -i 's|postgresql://directora:REPLACE_SAME_PASSWORD|postgresql://directora:dev_only_change_me|g' /opt/directora/.env
```

## ۵. مشکلات حل‌شده / شناخته‌شده (کد — بخشی روی GitHub نیست)

| موضوع | وضعیت روی `3d5e92f` | فیکس در PC (ممکن است unpushed باشد) |
|--------|---------------------|-------------------------------------|
| کوکی `Secure` روی HTTP | احتمالاً ناقص | `apps/web/src/auth/http.ts` — `sessionCookieSecure()` |
| حلقه `/login?callback=/admin` | باز | کوکی + `login-form` → `window.location.assign` |
| OTP «سقف شبکه» | باز | `clientIp` → `local`؛ skip rate limit on `local` در `service.ts` |
| `git pull` conflict روی `staging-redeploy.sh` | عملیاتی | از `git reset --hard origin/main` استفاده شود، نه pull |
| `Permission denied` اسکریپت | عملیاتی | `chmod +x` یا `bash scripts/staging-redeploy.sh` |
| preflight `REPLACE_*` در redeploy | روی سرور نیست | `scripts/staging-redeploy.sh` (local) |
| `pnpm seed` | اشتباه | دستور صحیح: `pnpm db:seed` |

مرجع ritual: `docs/13-staging-deploy-ritual.md`

## ۶. ورود / OTP (بعد از DB)

- `APP_ENV=development`, `SMS_PROVIDER=console`, `OTP_TEST_HELPER=1`
- OTP در لاگ: `tail -f /tmp/directora-web.log` → `otp console delivery for +98...`
- شمارهٔ فرم = همان شمارهٔ لاگ
- Redis rate limit: `docker compose exec -T redis redis-cli FLUSHDB`
- ادمین: بعد از ورود موفق → `pnpm admin:promote -- 09XXXXXXXXX` → `/admin`

## ۷. CSP در لاگ

خطوط JSON `csp-report` با `Content-Security-Policy-Report-Only` هستند — **مسدودکنندهٔ اجرا نیستند** (report-only). نباید مانع ورود باشند.

## ۸. فایل‌های حساس (فقط روی سرور)

- `/opt/directora/.env` — کامل؛ commit ممنوع
- الگو در repo: `.env.staging.example`

متغیرهای ضروری:

- `APP_URL=http://91.107.177.219:3000`
- `APP_ENV=development`
- `DATABASE_URL` / `POSTGRES_PASSWORD` هم‌خوان با volume
- `REDIS_URL=redis://127.0.0.1:56379`
- `AUTH_SECRET` (≥۱۶ کاراکتر، بدون placeholder)
- `ENCRYPTION_KEY` (۳۲ بایت hex)

## ۹. دستورات تشخیصی

```bash
cd /opt/directora
docker compose ps
pgrep -af "next start"
curl -s -o /dev/null -w "home %{http_code}\n" http://127.0.0.1:3000/
grep -E '^(APP_|DATABASE_|REDIS_|POSTGRES_)' .env | sed 's/\(PASSWORD=\).*/\1*** /'
docker compose exec -T postgres psql -U directora -d directora -c '\dt'
tail -n 50 /tmp/directora-web.log
```

## ۱۰. مخزن PC (توسعه)

- Root: `D:\had va bz1 bz2\bz50Instagram Automation SaaS Platform\Instagram Automation SaaS Platform`
- Node local: 24.7 (engine wants ≥24.15)
- تغییرات uncommitted/unpushed شامل: `staging-redeploy.sh`, `staging-db-check.sh`, auth fixes, `docs/13`, `CHANGELOG`

## ۱۱. چک‌لیست پذیرش staging

1. `pnpm db:migrate:deploy` بدون P1000
2. `pnpm db:seed` — «4 plans» یا مشابه در خروجی
3. `bash scripts/staging-redeploy.sh` تا انتها `==> done`
4. `curl` home و login → 200
5. OTP request + verify → redirect به `/app`
6. Cookie `directora_session` بدون `Secure` روی HTTP
7. `pnpm admin:promote` برای سوپرادمین

## ۱۲. CI/CD

Workflow: `.github/workflows/deploy-staging.yml` — نیاز Secrets: `STAGING_HOST`, `STAGING_USER`, `STAGING_SSH_KEY`

---

**اولویت Grok:** ویرایش `/opt/directora/.env` (DATABASE_URL)، سپس migrate/seed، سپس push لوکال از PC و redeploy برای فیکس‌های auth.