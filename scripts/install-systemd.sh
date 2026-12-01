#!/usr/bin/env bash
# Run on VPS once (root): creates user, log dir, installs systemd units.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIRECTORA_HOME="${DIRECTORA_HOME:-/var/lib/directora}"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "run as root: sudo bash scripts/install-systemd.sh" >&2
  exit 1
fi

mkdir -p "$DIRECTORA_HOME"

if ! id directora &>/dev/null; then
  useradd --system --home "$DIRECTORA_HOME" --shell /usr/sbin/nologin directora
else
  usermod -d "$DIRECTORA_HOME" directora
fi

chown directora:directora "$DIRECTORA_HOME"
chmod 0750 "$DIRECTORA_HOME"

chown -R directora:directora "$ROOT"
mkdir -p /var/log/directora
chown directora:directora /var/log/directora

sudo -u directora git config --global --add safe.directory "$ROOT" 2>/dev/null || true

chmod +x "$ROOT/scripts/next-start.sh"

install -m 0644 "$ROOT/deploy/systemd/directora-web.service" /etc/systemd/system/
install -m 0644 "$ROOT/deploy/systemd/directora-worker.service" /etc/systemd/system/
install -m 0644 "$ROOT/deploy/logrotate/directora" /etc/logrotate.d/directora

systemctl daemon-reload
systemctl enable directora-web directora-worker
echo "installed. start with: systemctl start directora-web directora-worker"