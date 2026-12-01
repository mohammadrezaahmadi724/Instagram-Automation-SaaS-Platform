#!/usr/bin/env bash
# Run on VPS once (root): creates user, log dir, installs systemd units.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "run as root: sudo bash scripts/install-systemd.sh" >&2
  exit 1
fi

if ! id directora &>/dev/null; then
  useradd --system --home /opt/directora --shell /usr/sbin/nologin directora
fi

chown -R directora:directora "$ROOT"
mkdir -p /var/log/directora
chown directora:directora /var/log/directora

install -m 0644 "$ROOT/deploy/systemd/directora-web.service" /etc/systemd/system/
install -m 0644 "$ROOT/deploy/systemd/directora-worker.service" /etc/systemd/system/

systemctl daemon-reload
systemctl enable directora-web directora-worker
echo "installed. start with: systemctl start directora-web directora-worker"