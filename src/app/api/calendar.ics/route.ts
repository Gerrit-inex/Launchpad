// ICS-Kalender-Feed zum Abonnieren (Google/Apple/Outlook).
// Filter per Query: ?providers=121,63 &rockets=164 &crewed=1 &lang=de|en
// Stabile UIDs je Start + SEQUENCE aus der Verschiebungs-Historie
// => Terminverschiebungen aktualisieren sich automatisch im Abo.

import { and, asc, count, eq, gt, inArray, lt, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { launchCrew, launches, netChanges, pads } from "@/db/schema";
import { siteUrl } from "@/lib/site";
import { splitLaunchName } from "@/components/LaunchCard";

export const dynamic = "force-dynamic";

function icsEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function icsDate(iso: string): string {
  return iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "").replace(/Z?$/, "Z");
}

// RFC 5545: Zeilen auf max. 75 Oktette falten
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (Buffer.byteLength(rest, "utf8") > 73) {
    let cut = 73;
    while (cut > 0 && Buffer.byteLength(rest.slice(0, cut), "utf8") > 73) cut--;
    out.push(rest.slice(0, cut));
    rest = " " + rest.slice(cut);
  }
  out.push(rest);
  return out.join("\r\n");
}

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const lang = url.searchParams.get("lang") === "en" ? "en" : "de";
  const providers = (url.searchParams.get("providers") ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0);
  const rockets = (url.searchParams.get("rockets") ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0);
  const crewedOnly = url.searchParams.get("crewed") === "1";

  const now = Date.now();
  const conds: SQL[] = [
    gt(launches.net, new Date(now - 24 * 3_600_000).toISOString()),
    lt(launches.net, new Date(now + 365 * 24 * 3_600_000).toISOString()),
  ];
  if (providers.length > 0) conds.push(inArray(launches.providerId, providers));
  if (rockets.length > 0) conds.push(inArray(launches.rocketConfigId, rockets));

  let rows = db
    .select()
    .from(launches)
    .where(and(...conds))
    .orderBy(asc(launches.net))
    .limit(500)
    .all();

  if (crewedOnly && rows.length > 0) {
    const crewedIds = new Set(
      db
        .select({ launchId: launchCrew.launchId })
        .from(launchCrew)
        .where(inArray(launchCrew.launchId, rows.map((l) => l.id)))
        .all()
        .map((r) => r.launchId),
    );
    rows = rows.filter((l) => crewedIds.has(l.id));
  }

  const padById = new Map(
    db.select().from(pads).all().map((p) => [p.id, p]),
  );
  const seqRows = rows.length > 0
    ? db
        .select({ launchId: netChanges.launchId, c: count() })
        .from(netChanges)
        .where(inArray(netChanges.launchId, rows.map((l) => l.id)))
        .groupBy(netChanges.launchId)
        .all()
    : [];
  const seqById = new Map(seqRows.map((r) => [r.launchId, r.c]));

  const base = siteUrl();
  const calName = lang === "de" ? "Launchpad – Raketenstarts" : "Launchpad – Rocket Launches";
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Launchpad//launchpad.earth//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(calName)}`,
    "X-WR-TIMEZONE:UTC",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
  ];

  for (const l of rows) {
    if (!l.net) continue;
    const { rocket, mission } = splitLaunchName(l.name);
    const pad = l.padId ? padById.get(l.padId) : undefined;
    const tentative = !["Go", "Success", "In Flight"].includes(l.statusAbbrev ?? "");
    const location = [pad?.name, pad?.locationName].filter(Boolean).join(", ");
    const desc = [
      mission ? (lang === "de" ? `Mission: ${mission}` : `Mission: ${mission}`) : null,
      l.providerName ? (lang === "de" ? `Anbieter: ${l.providerName}` : `Provider: ${l.providerName}`) : null,
      l.statusName ? `Status: ${l.statusName}` : null,
      `${base}/${lang}/launch/${l.slug ?? l.id}`,
    ]
      .filter(Boolean)
      .join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${l.id}@launchpad.earth`,
      `DTSTAMP:${icsDate(l.lastUpdated ?? new Date().toISOString())}`,
      `DTSTART:${icsDate(l.net)}`,
      `DTEND:${icsDate(new Date(new Date(l.net).getTime() + 3_600_000).toISOString())}`,
      `SUMMARY:${icsEscape(`🚀 ${rocket}${mission ? ` · ${mission}` : ""}`)}`,
      `DESCRIPTION:${icsEscape(desc)}`,
      ...(location ? [`LOCATION:${icsEscape(location)}`] : []),
      `URL:${base}/${lang}/launch/${l.slug ?? l.id}`,
      `STATUS:${tentative ? "TENTATIVE" : "CONFIRMED"}`,
      `SEQUENCE:${seqById.get(l.id) ?? 0}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");

  const body = lines.map(fold).join("\r\n") + "\r\n";
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="launchpad.ics"',
      "Cache-Control": "public, max-age=900",
    },
  });
}
