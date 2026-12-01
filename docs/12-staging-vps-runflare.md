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

## پیش‌نیاز روی سرور

| مورد | وضعیت روی `91.107.177.219` (آخرین بازبینی ATLAS) |
|------|---------------------------------------------------|
| Docker + Node ≥ 24.15 | انجام‌شده |
| Postgres/Redis روی loopback | انجام‌شده |
| SSH فقط با کلید | **در حال انجام** (ATLAS) |
| ufw (22، 80، 443؛ 3000 فقط در صورت نیاز IP) | **در حال انجام** |
| systemd برای web/worker | **باقی‌مانده** — `scripts/install-systemd.sh` |
| HTTPS / دامنه (ADR-016) | **نیازمند تصمیم مالک** — `deploy/Caddyfile` آماده |
| `.env` با `APP_ENV=staging` | الگو: `.env.staging.example` |

**مسیر deploy رسمی:** [docs/13-staging-deploy-ritual.md](13-staging-deploy-ritual.md)

## CI/CD

Workflow `deploy-staging` بعد از موفقیت `ci` روی `main`. Secrets: `STAGING_HOST`, `STAGING_USER`, `STAGING_SSH_KEY`.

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