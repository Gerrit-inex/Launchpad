// Auswertungen für den Analyse-Bereich — berechnet aus unserer eigenen
// Launch-Datenbank (Diagramme, Ereignisse) plus LL2-Statistiken (Configs/Agenturen).

import { and, asc, count, desc, eq, gt, inArray, lte, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { launchCrew, launchMedia, launches, rocketConfigs } from "@/db/schema";
import type { YearBucket } from "@/components/YearChart";

export type LaunchRow = typeof launches.$inferSelect;

const FAILURE_ABBREVS = ["Failure", "Partial Failure"];

function isFailure(l: LaunchRow): boolean {
  return FAILURE_ABBREVS.includes(l.statusAbbrev ?? "");
}

function whereFor(entity: { rocketConfigId?: number; providerId?: number }): SQL {
  return entity.rocketConfigId !== undefined
    ? eq(launches.rocketConfigId, entity.rocketConfigId)
    : eq(launches.providerId, entity.providerId!);
}

export function launchesFor(entity: {
  rocketConfigId?: number;
  providerId?: number;
}): LaunchRow[] {
  return db.select().from(launches).where(whereFor(entity)).orderBy(asc(launches.net)).all();
}

// Starts pro Jahr, gestapelt nach Erfolg/Fehlschlag/sonstig (max. letzte 40 Jahre)
export function yearBuckets(rows: LaunchRow[]): YearBucket[] {
  const map = new Map<number, YearBucket>();
  for (const l of rows) {
    if (!l.net) continue;
    const year = new Date(l.net).getUTCFullYear();
    if (!map.has(year)) map.set(year, { year, success: 0, failure: 0, other: 0 });
    const bucket = map.get(year)!;
    if (l.statusAbbrev === "Success") bucket.success++;
    else if (isFailure(l)) bucket.failure++;
    else bucket.other++;
  }
  const years = [...map.values()].sort((a, b) => a.year - b.year);
  return years.slice(-40);
}

export interface NotableEvent {
  kind: "maiden" | "failure" | "crewed" | "next";
  launch: LaunchRow;
  videoUrl: string | null;
}

function firstVideoUrl(launchId: string): string | null {
  const row = db
    .select()
    .from(launchMedia)
    .where(and(eq(launchMedia.launchId, launchId), eq(launchMedia.kind, "vid")))
    .orderBy(asc(launchMedia.priority))
    .limit(1)
    .get();
  return row?.url ?? null;
}

// Ereignis-Zeitleiste: Erstflug, Fehlstarts, bemannte Flüge, nächster Start
export function notableEvents(rows: LaunchRow[]): NotableEvent[] {
  const now = new Date().toISOString();
  const events: NotableEvent[] = [];
  const past = rows.filter((l) => l.net && l.net <= now);

  if (past.length > 0) {
    events.push({ kind: "maiden", launch: past[0], videoUrl: firstVideoUrl(past[0].id) });
  }
  for (const l of past.filter(isFailure).slice(-10)) {
    events.push({ kind: "failure", launch: l, videoUrl: firstVideoUrl(l.id) });
  }

  // Bemannte Flüge (max. 6, neueste zuerst)
  const pastIds = past.map((l) => l.id);
  if (pastIds.length > 0) {
    const crewedIds = new Set(
      db
        .select({ launchId: launchCrew.launchId })
        .from(launchCrew)
        .where(inArray(launchCrew.launchId, pastIds.slice(-500)))
        .all()
        .map((r) => r.launchId),
    );
    for (const l of past.filter((l) => crewedIds.has(l.id)).slice(-6)) {
      events.push({ kind: "crewed", launch: l, videoUrl: firstVideoUrl(l.id) });
    }
  }

  const next = rows.find((l) => l.net && l.net > now);
  if (next) events.push({ kind: "next", launch: next, videoUrl: firstVideoUrl(next.id) });

  // sortiert nach Datum, nächster Start zuletzt
  return events.sort((a, b) => (a.launch.net ?? "").localeCompare(b.launch.net ?? ""));
}

// Raketenflotte einer Organisation: Starts je Konfiguration
export function fleetFor(providerId: number) {
  return db
    .select({
      config: rocketConfigs,
      launchCount: count(launches.id),
    })
    .from(rocketConfigs)
    .innerJoin(launches, eq(launches.rocketConfigId, rocketConfigs.id))
    .where(eq(launches.providerId, providerId))
    .groupBy(rocketConfigs.id)
    .orderBy(desc(count(launches.id)))
    .all();
}

// Kennzahlen aus unseren eigenen Launch-Daten (Fallback, wenn LL2-Stats fehlen)
export function computedStats(rows: LaunchRow[]) {
  const now = new Date().toISOString();
  const past = rows.filter((l) => l.net && l.net <= now);
  const success = past.filter((l) => l.statusAbbrev === "Success").length;
  const failure = past.filter(isFailure).length;
  return {
    total: past.length,
    success,
    failure,
    upcoming: rows.length - past.length,
    firstNet: past[0]?.net ?? null,
    lastNet: past[past.length - 1]?.net ?? null,
  };
}

// ISO-8601-Dauer (z.B. "P21DT5H13M") menschenlesbar kürzen: "21d 5h"
export function formatTurnaround(iso: string | null): string | null {
  if (!iso) return null;
  const m = iso.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/);
  if (!m) return iso;
  const parts = [];
  if (m[1]) parts.push(`${m[1]}d`);
  if (m[2]) parts.push(`${m[2]}h`);
  if (m[3] && !m[1]) parts.push(`${m[3]}min`);
  return parts.join(" ") || iso;
}
