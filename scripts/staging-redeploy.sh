#!/usr/bin/env bash
# Run on the VPS from repo root (/opt/directora). Does not touch .env (untracked).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

bash "$ROOT/scripts/preflight.sh"

if [[ "${GIT_PULL:-1}" != "0" ]]; then
  sync_mode="${GIT_SYNC_MODE:-ff-only}"
  echo "==> git sync ($sync_mode)"
  git fetch origin main
  if [[ "$sync_mode" == "reset" ]]; then
    echo "WARNING: git reset --hard — only use with owner approval (GIT_SYNC_MODE=reset)" >&2
    git reset --hard origin/main
  else
    git merge --ff-only origin/main
  fi
else
  echo "==> git sync skipped (GIT_PULL=0)"
fi

echo "==> pnpm install"
if id directora &>/dev/null; then
  sudo -u directora env HOME="${DIRECTORA_HOME:-/var/lib/directora}" pnpm install
else
  pnpm install
fi

echo "==> db migrate"
pnpm db:migrate:deploy

echo "==> build"
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=3072}"
if id directora &>/dev/null; then
  sudo -u directora env HOME="${DIRECTORA_HOME:-/var/lib/directora}" NODE_OPTIONS="$NODE_OPTIONS" \
    bash -lc "cd '$ROOT' && pnpm build"
  chown -R directora:directora "$ROOT"
else
  pnpm build
fi

ln -sf "$ROOT/.env" "$ROOT/apps/web/.env"

if systemctl list-unit-files directora-web.service --no-legend 2>/dev/null | grep -q directora-web; then
  echo "==> restart via systemd"
  systemctl restart directora-web directora-worker
  systemctl is-active directora-web directora-worker
else
  echo "==> systemd units missing — install: sudo bash scripts/install-systemd.sh" >&2
  exit 1
fi

echo "==> done"
APP_URL_HINT="$(grep -E '^APP_URL=' "$ROOT/.env" | head -1 | cut -d= -f2- || echo 'http://127.0.0.1:3000')"
echo "    site: $APP_URL_HINT"
echo "    logs: tail -f /var/log/directora/web.log /var/log/directora/worker.log"