#!/usr/bin/env bash
# Run on the VPS from repo root (/opt/directora). Does not touch .env (untracked).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f "$ROOT/.env" ]]; then
  echo "missing $ROOT/.env — copy from .env.staging.example and fix passwords" >&2
  exit 1
fi
if grep -q 'REPLACE_' "$ROOT/.env"; then
  echo "==> .env still contains REPLACE_* placeholders. Edit /opt/directora/.env before deploy:" >&2
  grep 'REPLACE_' "$ROOT/.env" || true
  echo "    DATABASE_URL password must match POSTGRES_PASSWORD (set when postgres volume was first created)." >&2
  exit 1
fi

if [[ "${GIT_PULL:-1}" != "0" ]]; then
  echo "==> git sync (fetch + reset --hard origin/main)"
  git fetch origin main
  git reset --hard origin/main
else
  echo "==> git sync skipped (GIT_PULL=0)"
fi

echo "==> pnpm install"
pnpm install

echo "==> db migrate"
pnpm db:migrate:deploy

echo "==> build"
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=3072}"
pnpm build

echo "==> restart worker"
# Match every layer of the worker process tree (pnpm wrapper, sh, tsx cli, node loader) so redeploys never leave duplicates.
pkill -f "@directora/worker start" 2>/dev/null || true
pkill -f "$ROOT/apps/worker/node_modules/.*src/index.ts" 2>/dev/null || true
pkill -f "tsx/dist/preflight.cjs.*src/index.ts" 2>/dev/null || true
sleep 1
nohup pnpm --filter @directora/worker start >>/tmp/directora-worker.log 2>&1 &

echo "==> restart web (loads $ROOT/.env via next.config)"
pkill -f "next start" 2>/dev/null || true
sleep 1
if [[ ! -f "$ROOT/.env" ]]; then
  echo "missing $ROOT/.env" >&2
  exit 1
fi
ln -sf "$ROOT/.env" "$ROOT/apps/web/.env"
cd "$ROOT/apps/web"
# shellcheck source=/dev/null
set -a && source "$ROOT/.env" && set +a
nohup pnpm exec next start -H 0.0.0.0 -p 3000 >>/tmp/directora-web.log 2>&1 &

echo "==> done"
echo "    site: http://$(curl -s -4 ifconfig.me 2>/dev/null || echo 'YOUR_IP'):3000"
echo "    logs: tail -f /tmp/directora-web.log /tmp/directora-worker.log"