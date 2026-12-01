#!/usr/bin/env bash
# Validate /opt/directora/.env before deploy. Does not print secret values.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${DIRECTORA_ENV_FILE:-$ROOT/.env}"

fail() {
  echo "preflight: $1" >&2
  exit 1
}

[[ -f "$ENV_FILE" ]] || fail "missing $ENV_FILE"

if grep -q 'REPLACE_' "$ENV_FILE"; then
  echo "preflight: REPLACE_* placeholders found:" >&2
  grep 'REPLACE_' "$ENV_FILE" | sed 's/=.*/=***/' >&2
  fail 'edit .env and remove placeholders'
fi

for backup in "$ENV_FILE~" "$ENV_FILE.save" "$ENV_FILE.bak"; do
  [[ -e "$backup" ]] && fail "remove stale env backup: $backup"
done

duplicates="$(
  grep -E '^[A-Za-z_][A-Za-z0-9_]*=' "$ENV_FILE" | cut -d= -f1 | sort | uniq -d || true
)"
[[ -n "$duplicates" ]] && fail "duplicate keys in .env: $duplicates"

# shellcheck source=/dev/null
set -a && source "$ENV_FILE" && set +a

[[ -n "${AUTH_SECRET:-}" ]] || fail 'AUTH_SECRET missing'
[[ -n "${ENCRYPTION_KEY:-}" ]] || fail 'ENCRYPTION_KEY missing'
[[ ${#AUTH_SECRET} -ge 32 ]] || fail 'AUTH_SECRET must be at least 32 characters'
[[ ${#ENCRYPTION_KEY} -ge 32 ]] || fail 'ENCRYPTION_KEY must be at least 32 characters'
[[ "$AUTH_SECRET" != "$ENCRYPTION_KEY" ]] || fail 'AUTH_SECRET must differ from ENCRYPTION_KEY'

[[ -n "${DATABASE_URL:-}" ]] || fail 'DATABASE_URL missing'
[[ -n "${REDIS_URL:-}" ]] || fail 'REDIS_URL missing'

if [[ "${PREFLIGHT_SKIP_CONNECT:-0}" == "1" ]]; then
  echo "preflight: env file ok (connectivity skipped)"
  exit 0
fi

cd "$ROOT"
if ! docker compose exec -T redis redis-cli ping 2>/dev/null | grep -q PONG; then
  fail 'redis unreachable (docker compose up -d)'
fi
pnpm --filter @directora/db exec tsx "$ROOT/scripts/preflight-db.mjs"
echo "preflight: ok"