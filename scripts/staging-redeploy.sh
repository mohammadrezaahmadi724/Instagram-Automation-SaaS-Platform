#!/usr/bin/env bash
# Run on the VPS from repo root (/opt/directora). Does not touch .env (untracked).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ "${GIT_PULL:-1}" != "0" ]]; then
  echo "==> git pull"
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
pkill -f "@directora/worker exec tsx src/index.ts" 2>/dev/null || true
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