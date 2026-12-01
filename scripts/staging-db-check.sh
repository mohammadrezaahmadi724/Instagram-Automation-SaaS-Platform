#!/usr/bin/env bash
# From repo root on VPS. Finds a working Postgres password for 127.0.0.1:55432 (no host psql needed).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PORT="${DIRECTORA_PG_PORT:-55432}"
USER="${POSTGRES_USER:-directora}"
DB="${POSTGRES_DB:-directora}"

candidates=()
if [[ -f .env ]]; then
  # shellcheck source=/dev/null
  set -a && source .env && set +a
  [[ -n "${POSTGRES_PASSWORD:-}" ]] && candidates+=("$POSTGRES_PASSWORD")
fi
candidates+=(
  dev_only_change_me
  directora
)

# Use host network + PGPASSWORD — not `docker compose exec` (pg_hba trust inside container).
test_pw() {
  local pw="$1"
  docker run --rm --network host -e PGPASSWORD="$pw" postgres:18-alpine \
    psql -h 127.0.0.1 -p "$PORT" -U "$USER" -d "$DB" -tAc 'select 1' 2>/dev/null | grep -q '^1$'
}

echo "==> testing Postgres password (port $PORT, user $USER)"
for pw in "${candidates[@]}"; do
  echo -n "    try candidate (${#pw} chars) ... "
  if test_pw "$pw"; then
    echo "OK"
    echo ""
    echo "This candidate is the real Postgres password. Put the same value in POSTGRES_PASSWORD and in DATABASE_URL (/opt/directora/.env). It is intentionally not printed."
    exit 0
  fi
  echo "fail"
done

echo ""
echo "No password matched. Do NOT delete the volume without Mamal's approval (it destroys DB data)." >&2
echo "Find the real password, or reset it from inside the container (trust auth on localhost):" >&2
echo "  docker compose exec postgres psql -U directora -d directora -c \"ALTER USER directora PASSWORD '<new>'\"" >&2
echo "then set POSTGRES_PASSWORD and DATABASE_URL in .env to the same value." >&2
exit 1
