#!/usr/bin/env bash
# Clear OTP rate-limit keys on staging (run from repo root).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
docker compose exec -T redis redis-cli --scan --pattern 'otp:*' | while read -r key; do
  docker compose exec -T redis redis-cli DEL "$key"
done
echo "otp:* cleared"