#!/usr/bin/env bash
# Deployment auf den Produktionsserver (launchpad.earth).
# Aufruf: npm run deploy   (läuft unter Git Bash / WSL)
#
# Ablauf: Typprüfung -> Paket bauen -> hochladen -> DB-Backup auf dem Server
# -> Container neu bauen -> Smoke-Test. Bricht bei jedem Fehler sofort ab.
set -euo pipefail

SERVER="root@159.69.45.154"
REMOTE_DIR="/opt/launchpad"
URL="https://launchpad.earth/de"

cd "$(dirname "$0")/.."

echo "==> 1/6 Typprüfung"
npx tsc --noEmit

echo "==> 2/6 Unversionierte Änderungen?"
if [ -n "$(git status --porcelain)" ]; then
  echo "    WARNUNG: Es gibt uncommittete Änderungen — sie werden mit deployt."
  git status --short | head -10
fi

echo "==> 2b/6 Stand zu GitHub sichern"
if git remote get-url origin >/dev/null 2>&1; then
  git push origin master 2>&1 | tail -1 || echo "    WARNUNG: git push fehlgeschlagen — Deployment läuft trotzdem weiter."
fi

echo "==> 3/6 Paket bauen & hochladen"
tar --exclude=node_modules --exclude=.next --exclude=./data --exclude=.git \
    --exclude=.env --exclude=.claude --exclude='IP Adresse.txt' \
    -czf /tmp/launchpad-deploy.tar.gz .
scp -o BatchMode=yes -q /tmp/launchpad-deploy.tar.gz "$SERVER:/tmp/"
rm /tmp/launchpad-deploy.tar.gz

echo "==> 4/6 Datenbank-Backup auf dem Server"
ssh -o BatchMode=yes "$SERVER" "cd $REMOTE_DIR && \
  docker compose exec -T launchpad node -e \"
    const fs=require('fs');
    const db=require('better-sqlite3')('/app/data/raumfahrt.db');
    const name='/app/data/backup-'+new Date().toISOString().slice(0,10)+'.db';
    if (fs.existsSync(name)) fs.unlinkSync(name);
    db.exec(\\\"VACUUM INTO '\"+name+\"'\\\");
    console.log('Backup:', name);
    // nur die 5 neuesten Backups behalten
    const backups=fs.readdirSync('/app/data').filter(f=>f.startsWith('backup-')).sort();
    for (const old of backups.slice(0,-5)) fs.unlinkSync('/app/data/'+old);
  \""

echo "==> 5/6 Ausrollen (Container neu bauen)"
ssh -o BatchMode=yes "$SERVER" "cd $REMOTE_DIR && \
  tar -xzf /tmp/launchpad-deploy.tar.gz -C $REMOTE_DIR && rm /tmp/launchpad-deploy.tar.gz && \
  docker compose up -d --build 2>&1 | tail -3"

echo "==> 6/6 Smoke-Test"
sleep 15
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 30 "$URL")
if [ "$code" = "200" ]; then
  echo "✅ Deployment erfolgreich — $URL antwortet mit 200"
else
  echo "❌ Smoke-Test fehlgeschlagen (HTTP $code) — Logs prüfen:"
  echo "   ssh $SERVER 'cd $REMOTE_DIR && docker compose logs --tail 50 launchpad'"
  exit 1
fi
