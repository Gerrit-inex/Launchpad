# 🚀 Launchpad auf einem Hetzner-Server veröffentlichen

Dauer: ~30–45 Minuten. Kosten: ~4,50 €/Monat (Server) + ~5–10 €/Jahr (Domain).

## 1. Server bestellen

1. Konto anlegen auf [console.hetzner.cloud](https://console.hetzner.cloud)
2. Neues Projekt → **Server hinzufügen**:
   - Standort: **Nürnberg** oder **Falkenstein**
   - Image: **Ubuntu 24.04**
   - Typ: **CX22** (2 vCPU, 4 GB RAM — mehr als genug)
   - SSH-Key hinterlegen (empfohlen) oder Root-Passwort per Mail
3. Die **IP-Adresse** des Servers notieren (z.B. `203.0.113.10`)

## 2. Domain besorgen & DNS setzen

1. Domain registrieren (z.B. bei Hetzner DNS, Namecheap, INWX …)
2. Zwei DNS-Einträge anlegen, beide auf die Server-IP:
   - `A`-Record: `deinedomain.de` → `203.0.113.10`
   - `A`-Record: `www.deinedomain.de` → `203.0.113.10` (optional)

## 3. Server vorbereiten (einmalig)

Per SSH verbinden (`ssh root@203.0.113.10`) und ausführen:

```bash
apt update && apt upgrade -y
# Docker installieren (offizielles Skript)
curl -fsSL https://get.docker.com | sh
# Firewall: nur SSH, HTTP, HTTPS
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable
```

## 4. Projekt auf den Server bringen

Variante A — per Git (empfohlen, wenn das Projekt in einem Repo liegt):
```bash
git clone <repo-url> /opt/launchpad && cd /opt/launchpad
```

Variante B — direkt vom Windows-PC hochladen (PowerShell, im Projektordner):
```powershell
scp -r . root@203.0.113.10:/opt/launchpad
```
(`node_modules`, `.next` und `data` müssen nicht mit — sie werden auf dem
Server neu erzeugt. Notfalls vorher löschen oder Upload abwarten.)

## 5. Konfiguration auf dem Server

```bash
cd /opt/launchpad
cp .env.example .env
nano .env
```

Eintragen:
```
YOUTUBE_API_KEY=<dein Key>
ADMIN_PASSWORD=<starkes Passwort, nur für dich>
DOMAIN=deinedomain.de
```

## 6. Starten

```bash
docker compose up -d --build     # erster Start: baut das Image (~3–5 Min)
docker compose logs -f launchpad # Logs ansehen (Strg+C zum Verlassen)
```

Caddy holt automatisch das HTTPS-Zertifikat, sobald die DNS-Einträge
greifen (kann bis zu 1 Std. dauern). Danach: **https://deinedomain.de** 🎉

## 7. Datenbank erstbefüllen

Entweder auf dem Server neu aufbauen:
```bash
docker compose exec launchpad npm run backfill
```
…oder die lokal bereits gefüllte Datenbank hochladen (schneller, nimmt die
komplette Historie mit). Auf dem Windows-PC:
```powershell
scp data/raumfahrt.db root@203.0.113.10:/tmp/raumfahrt.db
```
Auf dem Server:
```bash
docker compose stop launchpad
docker cp /tmp/raumfahrt.db $(docker compose ps -q launchpad):/app/data/raumfahrt.db
docker compose start launchpad
```

## 8. Betrieb

| Aufgabe | Befehl (in /opt/launchpad) |
|---|---|
| Status | `docker compose ps` |
| Logs | `docker compose logs -f launchpad` |
| Sync sofort | `docker compose exec launchpad npm run sync` |
| Update einspielen | `git pull && docker compose up -d --build` |
| Neustart | `docker compose restart` |

- Der stündliche Sync läuft im Container automatisch (Minute 5).
- `restart: unless-stopped` startet alles nach einem Server-Reboot neu.

## 9. Backup

Die einzige wichtige Datei ist die SQLite-Datenbank im Volume:
```bash
docker compose exec launchpad sqlite3 /app/data/raumfahrt.db ".backup /app/data/backup.db" 2>/dev/null \
  || docker cp $(docker compose ps -q launchpad):/app/data/raumfahrt.db ./backup-$(date +%F).db
```
Zusätzlich empfohlen: Hetzner-Backups im Cloud-Panel aktivieren (+20% Serverpreis).

## Sicherheit — bereits eingebaut

- `/admin` ist per Passwort geschützt (Benutzer `admin`, Passwort = `ADMIN_PASSWORD`).
  Ohne gesetztes Passwort ist der Admin im Produktivbetrieb komplett gesperrt.
- API-Keys liegen nur in der `.env` auf dem Server (nicht im Docker-Image, nicht im Git).
- Caddy erzwingt HTTPS und erneuert Zertifikate automatisch.
