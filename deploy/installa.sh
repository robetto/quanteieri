#!/usr/bin/env bash
# Prima installazione su una VPS Debian o Ubuntu. Da eseguire come root:
#   bash installa.sh esempio.it [email-di-contatto] ["Nome del titolare"]
# Si può rilanciare: non rigenera il segreto e non tocca il database.
set -euo pipefail

DOMAIN="${1:?Uso: bash installa.sh <dominio> [email di contatto] [nome del titolare]}"
CONTACT_EMAIL="${2:-}"
OWNER_NAME="${3:-}"
REPO="https://github.com/robetto/quanteieri.git"
APP=/opt/quanteieri
DATA=/var/lib/quanteieri
ENV=/etc/quanteieri/api.env

if ss -ltn | grep -qE ':(80|443)\s' && ! systemctl is-active --quiet caddy; then
  echo "Le porte 80 o 443 sono già occupate da un altro programma (nginx, apache?)."
  echo "Mi fermo: Caddy non potrebbe partire. Vedi deploy/README.md, 'Se c'è già un altro programma sulle porte 80 e 443'."
  exit 1
fi

echo "== Pacchetti di sistema"
apt-get update
apt-get install -y curl git ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https openssl build-essential python3

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if ! command -v caddy >/dev/null; then
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update
  apt-get install -y caddy
fi

echo "== Utente e cartelle"
id quanteieri >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin quanteieri
mkdir -p "$APP" "$DATA/backup" /etc/quanteieri
chown -R quanteieri:quanteieri "$APP" "$DATA"
chmod 750 "$DATA"

echo "== Codice"
if [ ! -d "$APP/.git" ]; then
  runuser -u quanteieri -- env HOME="$DATA" git clone "$REPO" "$APP"
fi

echo "== Configurazione"
if [ ! -f "$ENV" ]; then
  sed "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -hex 32)|" "$APP/deploy/api.env.example" > "$ENV"
  chown root:quanteieri "$ENV"
  chmod 640 "$ENV"
fi
if [ -n "$CONTACT_EMAIL" ]; then
  printf 'VITE_CONTACT_EMAIL=%s\nVITE_OWNER_NAME=%s\n' "$CONTACT_EMAIL" "$OWNER_NAME" > "$APP/web/.env.production.local"
  chown quanteieri:quanteieri "$APP/web/.env.production.local"
fi

echo "== Servizi"
cp "$APP"/deploy/quanteieri-api.service "$APP"/deploy/quanteieri-backup.service "$APP"/deploy/quanteieri-backup.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable quanteieri-api quanteieri-backup.timer

echo "== Build e avvio"
bash "$APP/deploy/aggiorna.sh"
systemctl start quanteieri-backup.timer

echo "== Caddy"
# Ogni sito ha il suo file in /etc/caddy/sites: così sullo stesso server possono starcene altri.
mkdir -p /etc/caddy/sites
if ! grep -qs '^import sites/\*\.caddy' /etc/caddy/Caddyfile; then
  [ -f /etc/caddy/Caddyfile ] && cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.originale
  printf '# Un file per ogni sito, nella cartella sites.\nimport sites/*.caddy\n' > /etc/caddy/Caddyfile
fi
sed "s|DOMINIO|$DOMAIN|" "$APP/deploy/Caddyfile" > /etc/caddy/sites/quanteieri.caddy
caddy validate --config /etc/caddy/Caddyfile
systemctl enable caddy
systemctl reload caddy || systemctl restart caddy

echo
echo "Fatto. Il sito è su https://$DOMAIN (il certificato arriva in qualche secondo)."
