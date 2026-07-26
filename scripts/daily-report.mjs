// Sammelt die Tageszahlen für den Launchpad-Statusbericht:
//   - Umami-Besucherstatistik (heute vs. Vortag, Top-Seiten, Herkunft)
//   - Server-Gesundheit per SSH (Sync-Läufe, Abonnenten, Datenbestand)
// Ausgabe: kompaktes Markdown auf stdout — gedacht zur Analyse durch Claude.
// Aufruf: node scripts/daily-report.mjs

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Mini-.env-Parser (Skript läuft außerhalb von Next)
const env = {};
try {
  for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2];
  }
} catch { /* .env optional */ }

const UMAMI_URL = "https://stats.launchpad.earth";
const WEBSITE_ID = env.UMAMI_WEBSITE_ID ?? "20cd0b81-662f-455e-b927-bf7957a2f3d3";
const SERVER = "root@159.69.45.154";

const out = [];
const day = 24 * 3600 * 1000;
const now = Date.now();

out.push(`# Launchpad-Tagesdaten (${new Date().toISOString().slice(0, 16)}Z)`);

// --- 1. Erreichbarkeit ---
try {
  const res = await fetch("https://launchpad.earth/de", { redirect: "follow" });
  out.push(`\n## Erreichbarkeit\n- launchpad.earth: HTTP ${res.status}`);
} catch (e) {
  out.push(`\n## Erreichbarkeit\n- FEHLER: ${e.message}`);
}

// --- 2. Umami-Statistik ---
try {
  const login = await fetch(`${UMAMI_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "admin", password: env.UMAMI_ADMIN_PASSWORD }),
  }).then((r) => r.json());
  const auth = { Authorization: `Bearer ${login.token}` };
  const get = (path) => fetch(`${UMAMI_URL}${path}`, { headers: auth }).then((r) => r.json());

  const stats = await get(`/api/websites/${WEBSITE_ID}/stats?startAt=${now - day}&endAt=${now}`);
  const prev = await get(`/api/websites/${WEBSITE_ID}/stats?startAt=${now - 2 * day}&endAt=${now - day}`);
  const val = (x) => (typeof x === "object" && x !== null ? (x.value ?? 0) : (x ?? 0));
  out.push(`\n## Besucher (letzte 24h, Vergleich Vortag in Klammern)
- Besucher: ${val(stats.visitors)} (${val(prev.visitors)})
- Seitenaufrufe: ${val(stats.pageviews)} (${val(prev.pageviews)})
- Besuche: ${val(stats.visits)} (${val(prev.visits)})
- Absprungrate-Basis bounces: ${val(stats.bounces)} (${val(prev.bounces)})`);

  const metrics = async (type, limit = 8) =>
    get(`/api/websites/${WEBSITE_ID}/metrics?type=${type}&startAt=${now - day}&endAt=${now}&limit=${limit}`);
  const fmt = (rows) =>
    (Array.isArray(rows) ? rows : []).map((r) => `  - ${r.x ?? "(direkt)"}: ${r.y}`).join("\n") || "  - (keine Daten)";
  out.push(`\n### Top-Seiten (24h)\n${fmt(await metrics("url"))}`);
  out.push(`\n### Referrer (24h)\n${fmt(await metrics("referrer", 6))}`);
  out.push(`\n### Länder (24h)\n${fmt(await metrics("country", 6))}`);

  // Bot-Indikatoren: Verweildauer, Absprungrate, Browser-/Gerätemix.
  // Hinweis: Umami trackt per JavaScript — klassische Crawler (führen kein JS
  // aus) tauchen hier gar nicht erst auf. Diese Zahlen zeigen also nur
  // JS-fähige Bots; echter Bot-Traffic auf Serverebene liegt höher.
  const visits = val(stats.visits);
  const bounceRate = visits > 0 ? Math.round((val(stats.bounces) / visits) * 100) : 0;
  const avgSec = visits > 0 ? Math.round(val(stats.totaltime) / visits) : 0;
  out.push(`\n### Bot-Indikatoren (24h)
- Absprungrate: ${bounceRate} % · Ø Besuchsdauer: ${avgSec} s
- Browser:\n${fmt(await metrics("browser", 6))}
- Geräte:\n${fmt(await metrics("device", 4))}
- Betriebssysteme:\n${fmt(await metrics("os", 5))}`);
} catch (e) {
  out.push(`\n## Besucher\n- Umami-Abruf fehlgeschlagen: ${e.message}`);
}

// --- 3. Server-Gesundheit per SSH ---
try {
  const remote = execFileSync(
    "ssh",
    [
      "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", SERVER,
      `cd /opt/launchpad && docker compose exec -T launchpad node -e "
const db = require('better-sqlite3')('/app/data/raumfahrt.db');
const q = (s) => db.prepare(s).all();
const dayAgo = new Date(Date.now() - 86400000).toISOString();
console.log(JSON.stringify({
  launches: q('select count(*) c from launches')[0].c,
  upcoming7d: q(\\"select count(*) c from launches where net > datetime('now') and net < datetime('now', '+7 days')\\")[0].c,
  syncRuns: q(\\"select source, ok, items, message from sync_log where finished_at > '\\" + dayAgo + \\"' order by id desc limit 40\\"),
  subscribers: q('select count(*) c from subscribers')[0].c,
  confirmed: q('select count(*) c from subscribers where confirmed_at is not null')[0].c,
  mailsSent24h: q(\\"select count(*) c from sent_notifications where sent_at > '\\" + dayAgo + \\"'\\")[0].c,
  reschedules24h: q(\\"select count(*) c from net_changes where detected_at > '\\" + dayAgo + \\"'\\")[0].c
}))"`,
    ],
    { encoding: "utf8", timeout: 60000 },
  );
  const s = JSON.parse(remote.trim().split("\n").pop());
  const failed = s.syncRuns.filter((r) => !r.ok);
  const bySource = {};
  for (const r of s.syncRuns) bySource[r.source] = (bySource[r.source] ?? 0) + 1;
  out.push(`\n## Server & Daten
- Starts in DB: ${s.launches} (davon nächste 7 Tage: ${s.upcoming7d})
- Terminverschiebungen erkannt (24h): ${s.reschedules24h}
- E-Mail-Abonnenten: ${s.confirmed} bestätigt / ${s.subscribers} gesamt
- Mails versendet (24h): ${s.mailsSent24h}
- Sync-Läufe (24h): ${s.syncRuns.length} — davon fehlgeschlagen: ${failed.length}${
    failed.length > 0
      ? "\n  Fehler: " + failed.slice(0, 3).map((f) => `${f.source}: ${f.message}`).join(" | ")
      : ""
  }
- Läufe je Quelle: ${Object.entries(bySource).map(([k, v]) => `${k}:${v}`).join(", ")}`);
} catch (e) {
  out.push(`\n## Server & Daten\n- SSH-Abruf fehlgeschlagen: ${e.message.slice(0, 200)}`);
}

console.log(out.join("\n"));
