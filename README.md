# 🚀 Launchpad

Webanwendung für Raumfahrt-Fans: alle Raketenstarts der Vergangenheit und Zukunft,
Startkalender, Nutzlast-/Crew-Infos und ein Medien-Reiter (Livestreams, YouTube, News)
je Start, Rakete und Mission. Zweisprachig (DE/EN), mit frei wählbarer Zeitzone.

## Datenquellen (dieselben wie rocketlaunch.org)

| Quelle | Zweck | Limit |
|---|---|---|
| [Launch Library 2](https://thespacedevs.com/llapi) (The Space Devs) | Starts, Raketen, Missionen, Astronauten, Livestream-Links | 15 Requests/Std (free) |
| [Spaceflight News API](https://api.spaceflightnewsapi.net/v4/docs/) | News-Artikel, per Launch-ID verknüpft | frei |
| YouTube Data API v3 | Videos im Medien-Reiter | 10.000 Einheiten/Tag (Key nötig) |

Die App fragt die APIs **nie pro Seitenaufruf** ab. Ein Sync-Worker (node-cron im
Next.js-Prozess, Minute 5 jeder Stunde) schreibt in eine lokale SQLite-Datenbank
(`data/raumfahrt.db`); alle Seiten lesen nur aus der DB. Das LL2-Budget ist auf
12 Requests/Std begrenzt (Sicherheitspuffer).

## Einrichtung

```bash
npm install
npm run backfill   # Erstbefüllung: Starts, Astronauten, News (einmalig)
npm run dev        # http://localhost:3000 — Sync läuft automatisch stündlich
```

Optional: YouTube-Key in `.env` eintragen (`YOUTUBE_API_KEY=...`), dann erscheinen
YouTube-Videos in den Medien-Reitern.

**Historie:** Die volle Start-Historie (~8.000 Starts seit 1957) liegt nur auf der
limitierten Produktions-API. Der stündliche Sync lädt sie automatisch schrittweise
nach (~600 Starts/Stunde, neueste zuerst) — nach ca. 13 Betriebsstunden ist sie
vollständig. Fortschritt: Tabelle `sync_log`, Quelle `ll2_history`.

## Sync-Strategie

- **Stündlich (Delta):** `last_updated__gte` — nur geänderte/neue Starts
  (Verschiebungen, Statuswechsel, neue Livestream-Links). 1–2 Requests.
- **Alle 6 Std:** komplette Auffrischung der nächsten 100 Starts (Sicherheitsnetz).
- **Stündlich:** neue News-Artikel (SNAPI, Cursor auf `published_at`).
- **YouTube:** nur anstehende Starts + deren Raketen, 12h-Cache je Entität,
  hartes Tagesbudget 9.000 Einheiten. Detailseiten frischen ihren Cache bei
  Bedarf selbst auf.
- **Historie:** Trickle-Backfill mit dem Restbudget (s.o.).

Manueller Lauf: `npm run sync`. Jeder Schritt wird in `sync_log` protokolliert;
der Zeitpunkt des letzten erfolgreichen Syncs steht im Footer der App.

## Nützliche Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklung (inkl. stündlichem Sync) |
| `npm run build && npm start` | Produktion |
| `npm run sync` | Sync sofort ausführen |
| `npm run backfill` | Erstbefüllung / Fortsetzung nach Abbruch |
| `npm run db:generate` | Migration nach Schema-Änderung erzeugen |
| `npm run db:studio` | Drizzle Studio (DB-Browser) |

Migrationen werden beim Start automatisch angewendet (`src/db/index.ts`).

## Workflow: Entwickeln → Committen → Deployen

Die Seite läuft produktiv auf **https://launchpad.earth** (Hetzner, `/opt/launchpad`).

1. Lokal entwickeln (`npm run dev`) und testen — die lokale DB ist unabhängig vom Server
2. Änderungen committen (`git add -A && git commit`)
3. **`npm run deploy`** — prüft Typen, lädt hoch, macht ein DB-Backup auf dem
   Server (letzte 5 werden aufbewahrt), baut den Container neu und macht einen
   Smoke-Test. Bricht bei Fehlern ab.

Die Produktions-Datenbank liegt im Docker-Volume und wird von Deployments nie
angefasst; Schema-Migrationen laufen beim Containerstart automatisch.

Nützlich auf dem Server (`ssh root@159.69.45.154`, in `/opt/launchpad`):
`docker compose logs -f launchpad` · `docker compose ps` · `docker compose restart`

## Technik

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · SQLite (better-sqlite3) ·
Drizzle ORM · next-intl (DE/EN) · node-cron · date-fns-tz

- `src/sync/` — Sync-Worker (Delta, Upcoming, Historie, News, YouTube)
- `src/lib/` — API-Clients (mit Rate-Limiter), Zeit-/Medien-Helfer
- `src/app/[locale]/` — Seiten (Start, Kalender, Starts, Raketen, Missionen, Astronauten)
- Zeitzone: Cookie `tz`, Standard = Browser-Zeitzone, überall umschaltbar
