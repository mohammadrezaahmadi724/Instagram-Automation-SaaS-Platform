# VPS staging (Runflare، آلمان)

تاریخ: ۱۴۰۴/۰۹/۱۰

این سند مکمل [docs/11-launch-checklist.md](11-launch-checklist.md) است و برای **اولین سرور خارج (staging)** نوشته شده تا اتصال `live` به Meta ممکن شود. دامنه و Compose تولید هنوز در چک‌لیست اصلی باز است.

## انتخاب در پورتال Runflare

| گام | انتخاب پیشنهادی | دلیل |
|-----|-----------------|------|
| لوکیشن | **آلمان** (آلمان/هتزنر) | egress پایدار به `graph.instagram.com`؛ قیمت مناسب |
| پلن | **CAX11** (۴ GB RAM، ۲ vCPU، ۴۰ GB) | برای staging با Docker (Postgres+Redis) + Next + worker کافی است؛ بعد از رشد scale کنید |
| سیستم‌عامل | **Ubuntu 24.04 LTS** (اگر در لیست فقط «Ubuntu» است، نسخهٔ **24.04** را بزنید) | مستندات Node/Docker، پشتیبانی بلندمدت، هم‌خوان با CI لینوکس |
| نام سرور | مثلاً `directora-staging-de` | تشخیص آسان |

از **CentOS** (EOL) و **Fedora** (چرخهٔ کوتاه) برای SaaS اولیه پرهیز کنید. **Debian 12** هم قابل قبول است اگر Ubuntu در دسترس نبود.

## پیش‌نیاز روی سرور (بعد از ساخت VPS)

1. SSH با کلید (رمز root را عوض کنید).
2. فایروال: فقط **22، 80، 443** باز؛ Postgres/Redis فقط روی `127.0.0.1` (مثل compose توسعه).
3. نصب: Docker Engine + Compose plugin، Git، و **Node ≥ 24.15** (یا build روی GitHub Actions و deploy image — در صورت نبودن Dockerfile در مخزن، فعلاً Node روی سرور لازم است).
4. دامنه یا subdomain + **HTTPS** (Caddy یا Nginx + Let’s Encrypt) قبل از ثبت OAuth/Webhook در Meta.
5. `.env` staging روی IP: `APP_ENV=development`، `SMS_PROVIDER=console`، `OTP_TEST_HELPER=1` (فقط staging؛ با `next start` هم OTP کنسول کار می‌کند). تولید واقعی: `APP_ENV=production`، SMS واقعی، بدون test helper.

## استقرار مجدد بعد از تغییر کد (روی VPS)

`.env` در git نیست؛ روی سرور دست‌نخورده می‌ماند.

**روی PC (بعد از هر تغییر):**

```bash
git add -A
git commit -m "fix(web): ..."
git push origin main
```

**روی سرور (Termius):**

```bash
cd /opt/directora
chmod +x scripts/staging-redeploy.sh
./scripts/staging-redeploy.sh
```

یا دستی:

```bash
cd /opt/directora
git fetch origin main
git reset --hard origin/main   # فقط روی سرور staging؛ هرگز تغییر محلی نگه نمی‌دارد
pnpm install
pnpm db:migrate:deploy
export NODE_OPTIONS=--max-old-space-size=3072
pnpm build
```

سپس worker و web را restart کن (`pkill` + `nohup`؛ جزئیات در `scripts/staging-redeploy.sh`).

چک: `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/` باید `200` باشد.

## CI/CD خودکار (GitHub Actions)

Workflow: `.github/workflows/deploy-staging.yml` — با هر **push به `main`** (یا دستی **Actions → deploy-staging → Run**).

### یک‌بار روی سرور

1. SSH با کلید برای GitHub (بدون passphrase):
   - روی PC: `ssh-keygen -t ed25519 -f staging-deploy -N ""`
   - محتوای `staging-deploy.pub` را در سرور بچسبان: `~/.ssh/authorized_keys`
2. مسیر پروژه: `/opt/directora` و `git remote` به همان repo.

### Secrets در GitHub (repo → Settings → Secrets and variables → Actions)

| نام | مقدار |
|-----|--------|
| `STAGING_HOST` | `91.107.177.219` |
| `STAGING_USER` | `root` |
| `STAGING_SSH_KEY` | محتوای فایل **خصوصی** `staging-deploy` (کل PEM) |
| `STAGING_PATH` | اختیاری؛ پیش‌فرض `/opt/directora` |

بعد از تنظیم: هر `git push origin main` روی PC → چند دقیقه بعد سایت با build جدید بالا می‌آید.

**توجه:** deploy موازی با CI است؛ برای تولید بهتر است بعداً deploy فقط پس از سبز شدن CI باشد.

### پاک کردن سقف OTP روی سرور

```bash
chmod +x scripts/clear-otp-redis.sh
./scripts/clear-otp-redis.sh
```

یا: `docker compose exec -T redis redis-cli FLUSHDB` (فقط staging).

## تست قبل از خرید/دیپلوی (روی PC)

ترتیب:

```powershell
pnpm services:up
docker compose ps   # هر دو healthy
pnpm db:migrate:dev
pnpm db:seed
pnpm test:integration
pnpm test:e2e       # Redis/Postgres باید بالا باشند
pnpm build          # بدون نیاز به DB در زمان build برای /admin
```

اگر `test:e2e` با `ECONNREFUSED 127.0.0.1:56379` شکست خورد یعنی **Redis خاموش** است یا `pnpm services:up` زده نشده.

## گام بعدی محصول (خارج از این سند)

- Compose/Dockerfile تولید (چک‌لیست ۱۱ هنوز به «Docker Compose تولید» اشاره می‌کند؛ در مخزن فقط `docker-compose.yml` توسعه است).
- ADR-016 دامنه، ADR-008 SMS، App Review Meta.