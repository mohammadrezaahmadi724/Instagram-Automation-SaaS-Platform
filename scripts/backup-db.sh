#!/usr/bin/env bash
# Daily backup: pg_dump via docker compose. Retains 7 days.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
DEST="${DIRECTORA_BACKUP_DIR:-/var/backups/directora}"
RETAIN_DAYS="${DIRECTORA_BACKUP_RETAIN_DAYS:-7}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="$DEST/directora-$STAMP.sql.gz"

mkdir -p "$DEST"
# shellcheck source=/dev/null
set -a && source "$ROOT/.env" && set +a

docker compose exec -T postgres pg_dump -U "${POSTGRES_USER:-directora}" "${POSTGRES_DB:-directora}" | gzip -9 >"$FILE"
find "$DEST" -name 'directora-*.sql.gz' -mtime +"$RETAIN_DAYS" -delete
echo "backup: $FILE"