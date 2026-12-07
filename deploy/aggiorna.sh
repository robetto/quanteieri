#!/usr/bin/env bash
# Aggiorna il sito all'ultima versione del ramo main. Da eseguire come root:
#   bash /opt/quanteieri/deploy/aggiorna.sh
set -euo pipefail

APP=/opt/quanteieri
DB=/var/lib/quanteieri/quanteieri.db
# HOME serve a npm e git, che altrimenti cercherebbero in /root.
as() { runuser -u quanteieri -- env HOME=/var/lib/quanteieri "$@"; }

cd "$APP"
as git pull --ff-only

# Una copia del database prima di toccare qualcosa: le migrazioni partono al riavvio.
if [ -f "$DB" ] && [ -d "$APP/api/node_modules" ]; then
  (cd api && as node scripts/backup.mjs "$DB" /var/lib/quanteieri/backup 14)
fi

echo "== API"
(cd api && as npm ci && as npm run build)

echo "== Sito"
(cd web && as npm ci && as npm run build)

systemctl restart quanteieri-api

for i in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1; then
    echo "API attiva. Versione: $(as git log -1 --format='%h %s')"
    exit 0
  fi
  sleep 1
done
echo "L'API non risponde. Guarda: journalctl -u quanteieri-api -n 50"
exit 1
