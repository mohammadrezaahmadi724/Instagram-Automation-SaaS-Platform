# آیین deploy staging (بعد از هر تغییر کد)

این سند برای سرور `91.107.177.219` و مسیر `/opt/directora` است. **`.env` روی سرور commit نمی‌شود.**

## ترتیب درست: Git یا `.env`؟

| مشکل | push به Git کمک می‌کند؟ |
|------|-------------------------|
| `P1000` و `REPLACE_SAME_PASSWORD` در `.env` | **خیر** — فقط ویرایش `/opt/directora/.env` روی VPS |
| اسکریپت redeploy، OTP، کوکی، صفحهٔ اصلی | **بله** — push از PC سپس `bash scripts/staging-redeploy.sh` |

**الان:** اول `.env` + `pnpm db:migrate:deploy`؛ بعداً push برای کدهای جدید.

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
chmod +x scripts/staging-redeploy.sh   # یک‌بار؛ یا همیشه:
bash scripts/staging-redeploy.sh
```

این اسکریپت خودش `git fetch` + `reset --hard origin/main` می‌زند (**هرگز `git pull` جدا نزن** اگر روی سرور فایلی دست‌خورد).

| خطا | معنی | کار |
|-----|------|-----|
| `local changes would be overwritten` | روی سرور فایل tracked عوض شده | `git fetch origin main && git reset --hard origin/main` |
| `Permission denied` روی اسکریپت | فایل اجرایی نیست | `chmod +x scripts/staging-redeploy.sh` یا `bash scripts/staging-redeploy.sh` |
| `P1000 Authentication failed` | `DATABASE_URL` با رمز واقعی Postgres یکی نیست | بخش **رمز Postgres** پایین |
| `HTTP 000` | `next start` روشن نیست | `docker compose up -d` سپس redeploy یا start سریع web |

### رمز Postgres (خطای `P1000`)

در `.env` شما هنوز `REPLACE_SAME_PASSWORD` بود — migrate و بخشی از اپ **واقعاً به DB وصل نمی‌شوند**.

1. رمز volume از **اولین** `docker compose up` ثبت شده (معمولاً `dev_only_change_me` اگر همان موقع در `.env` بود).
2. تست از روی سرور (**بدون نصب `psql` روی Ubuntu**):

```bash
cd /opt/directora
bash scripts/staging-db-check.sh
```

یا دستی:

```bash
docker run --rm --network host -e PGPASSWORD=dev_only_change_me postgres:18-alpine \
  psql -h 127.0.0.1 -p 55432 -U directora -d directora -c 'select 1'
```

اگر `1` برگشت، در `nano /opt/directora/.env` هر دو را یکسان کن:

```env
POSTGRES_PASSWORD=dev_only_change_me
DATABASE_URL=postgresql://directora:dev_only_change_me@127.0.0.1:55432/directora
```

اگر تست بالا fail شد، رمز volume چیز دیگری است. **volume را پاک نکن** (داده از بین می‌رود). به‌جای آن رمز را از داخل کانتینر عوض کن (روی localhost کانتینر auth از نوع trust است):

```bash
docker compose exec postgres psql -U directora -d directora -c "ALTER USER directora PASSWORD '<رمز-قوی-جدید>'"
```

سپس همان رمز را در `POSTGRES_PASSWORD` و `DATABASE_URL` فایل `.env` بگذار و `pnpm db:migrate:deploy` را بزن. توجه: تست با `psql -h 127.0.0.1` **داخل** کانتینر هر رمزی را قبول می‌کند (trust)؛ برای تست واقعی از `scripts/staging-db-check.sh` یا از IP شبکهٔ کانتینر استفاده کن.
بعد: `bash scripts/staging-redeploy.sh`

### سایت بالا نمی‌آید (شروع سریع)

```bash
cd /opt/directora
docker compose up -d
docker compose ps
curl -s -o /dev/null -w "HTTP %{http_code}\n" http://127.0.0.1:3000/ || true
pgrep -af "next start" || echo "web not running"
tail -n 40 /tmp/directora-web.log
```

اگر **build قبلی** هنوز روی دیسک است و فقط پروسهٔ web مرده:

```bash
cd /opt/directora
ln -sf /opt/directora/.env /opt/directora/apps/web/.env
pkill -f "next start" 2>/dev/null || true
sleep 1
cd /opt/directora/apps/web
set -a && source /opt/directora/.env && set +a
nohup pnpm exec next start -H 0.0.0.0 -p 3000 >>/tmp/directora-web.log 2>&1 &
sleep 3
curl -s -o /dev/null -w "HTTP %{http_code}\n" http://127.0.0.1:3000/
```

اگر `000` یا `5xx` یا لاگ «Cannot find module / .next» → حتماً `./scripts/staging-redeploy.sh` (build کامل).

این اسکریپت: `pnpm install`، `db:migrate:deploy`، `pnpm build`، restart worker و web را انجام می‌دهد.

### بعد از deploy

1. `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000/` → باید `200`
2. اگر **ورود / OTP** عوض شد: در مرورگر کوکی‌های `91.107.177.219` را پاک کن یا ناشناس
3. ورود: `http://91.107.177.219:3000/login` (بدون `callback=/admin`؛ اول `/app`)
4. **همان شماره** در فرم و در لاگ OTP (`+989...`)؛ کد فقط برای همان شماره معتبر است
5. ادمین (فقط بعد از یک بار ورود موفق): `pnpm admin:promote -- 09XXXXXXXXX` سپس `/admin`

### اگر OTP سقف خورد

پیام **«سقف درخواست این شبکه»** روی VPS بدون nginx معمولاً یعنی Redis هنوز شمارندهٔ قدیمی `otp:hour:ip:local` دارد (همهٔ تست‌ها یک IP مشترک بودند).

```bash
cd /opt/directora
docker compose exec -T redis redis-cli FLUSHDB
# web را با env درست دوباره بالا بیاور
pkill -f "next start" 2>/dev/null || true
cd /opt/directora/apps/web
set -a && source /opt/directora/.env && set +a
nohup pnpm exec next start -H 0.0.0.0 -p 3000 >>/tmp/directora-web.log 2>&1 &
```

چک env داخل پروسهٔ web:

```bash
grep -E '^APP_ENV=' /opt/directora/.env
curl -s http://127.0.0.1:3000/api/health
curl -s -o /dev/null -w "home %{http_code}\n" http://127.0.0.1:3000/
curl -s -o /dev/null -w "login %{http_code}\n" http://127.0.0.1:3000/login
```

### چرا `/login` باز می‌شود ولی `/` نه؟

- **لاگین** به DB در رندر اولیه وابسته نیست؛ **صفحهٔ اصلی** پلن‌ها را از Postgres می‌خواند.
- اگر `DATABASE_URL` اشتباه باشد یا Postgres خاموش باشد، `/` ممکن است ۵۰۰ یا timeout بدهد و `/login` سالم بماند.
- راه‌حل: `docker compose up -d`، `pnpm db:migrate:deploy`، `pnpm db:seed` (یک بار)، سپس `bash scripts/staging-redeploy.sh`.

**اجرا بدون redeploy کامل** (`nohup next start` دستی) کد قدیمی می‌ماند و env ممکن است ناقص باشد — برای پایدار بودن همیشه `staging-redeploy.sh` را ترجیح بده.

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