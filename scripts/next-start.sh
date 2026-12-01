#!/usr/bin/env bash
# systemd ExecStart — reads DIRECTORA_BIND_HOST from EnvironmentFile.
set -euo pipefail
cd "$(dirname "$0")/../apps/web"
HOST="${DIRECTORA_BIND_HOST:-127.0.0.1}"
PORT="${DIRECTORA_WEB_PORT:-3000}"
exec pnpm exec next start -H "$HOST" -p "$PORT"