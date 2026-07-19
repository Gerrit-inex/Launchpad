// Import & Sync von Starts aus der Launch Library 2.
// Alle Feldzugriffe defensiv, da LL2 zwischen Versionen Feldformen ändert
// (z.B. image: String -> Objekt, family -> families[]).

import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  agencies,
  astronauts,
  launchCrew,
  launchMedia,
  launches,
  netChanges,
  pads,
  rocketConfigs,
} from "@/db/schema";
import { LL2_DEV, LL2_PROD, asName, imageUrl, ll2Fetch, type Ll2Paged } from "@/lib/ll2";
import { getState, setState, type RunResult } from "./state";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// Entfernt undefinierte/null-Werte, damit Upserts aus abgespeckten Objekten
// (z.B. Agentur eingebettet im Launch) vorhandene Detail-Statistiken
// nicht mit null überschreiben.
function definedOnly<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== null && v !== undefined),
  ) as Partial<T>;
}

export function upsertAgency(a: Any): number | null {
  if (!a?.id) return null;
  const core = {
    id: a.id as number,
    name: (a.name as string) ?? "?",
    abbrev: a.abbrev ?? null,
    type: asName(a.type),
    countryCode:
      a.country_code ??
      (Array.isArray(a.country) ? a.country[0]?.alpha_2_code : null) ??
      null,
    description: a.description ?? null,
    logoUrl: imageUrl(a.logo_url ?? a.logo),
    imageUrl: imageUrl(a.image_url ?? a.image),
    infoUrl: a.info_url ?? null,
    wikiUrl: a.wiki_url ?? null,
  };
  // Statistiken liefert nur der detaillierte Agentur-Endpunkt
  const stats = definedOnly({
    foundingYear: num(a.founding_year),
    administrator: a.administrator ?? null,
    launchersText: a.launchers ?? null,
    spacecraftText: a.spacecraft ?? null,
    totalLaunchCount: num(a.total_launch_count),
    successfulLaunches: num(a.successful_launches),
    failedLaunches: num(a.failed_launches),
    pendingLaunches: num(a.pending_launches),
    consecutiveSuccessfulLaunches: num(a.consecutive_successful_launches),
  });
  db.insert(agencies)
    .values({ ...core, ...stats })
    .onConflictDoUpdate({ target: agencies.id, set: { ...core, ...stats } })
    .run();
  return core.id;
}

export function upsertRocketConfig(c: Any): number | null {
  if (!c?.id) return null;
  const family =
    typeof c.family === "string"
      ? c.family
      : Array.isArray(c.families)
        ? c.families.map((f: Any) => asName(f)).filter(Boolean).join(", ")
        : null;
  const manufacturer = Array.isArray(c.manufacturer)
    ? asName(c.manufacturer[0])
    : (asName(c.manufacturer) ??
      (Array.isArray(c.families) ? asName(c.families[0]?.manufacturer?.[0]) : null));
  const core = {
    id: c.id as number,
    name: (c.name as string) ?? "?",
    fullName: c.full_name ?? null,
    family,
    variant: c.variant ?? null,
    description: c.description ?? null,
    manufacturerName: manufacturer,
    imageUrl: imageUrl(c.image_url ?? c.image),
    infoUrl: c.info_url ?? null,
    wikiUrl: c.wiki_url ?? null,
  };
  // Detail-Statistiken (nur im Launcher-Config-Endpunkt enthalten)
  const stats = definedOnly({
    length: num(c.length),
    diameter: num(c.diameter),
    maidenFlight: c.maiden_flight ?? null,
    leoCapacity: num(c.leo_capacity),
    gtoCapacity: num(c.gto_capacity),
    geoCapacity: num(c.geo_capacity),
    ssoCapacity: num(c.sso_capacity),
    launchCount: num(c.total_launch_count ?? c.launch_count),
    successfulLaunches: num(c.successful_launches),
    failedLaunches: num(c.failed_launches),
    pendingLaunches: num(c.pending_launches),
    consecutiveSuccessfulLaunches: num(c.consecutive_successful_launches),
    attemptedLandings: num(c.attempted_landings),
    successfulLandings: num(c.successful_landings),
    failedLandings: num(c.failed_landings),
    active: c.active === true ? 1 : c.active === false ? 0 : null,
    reusable: c.reusable === true ? 1 : c.reusable === false ? 0 : null,
    minStage: num(c.min_stage),
    maxStage: num(c.max_stage),
    launchMass: num(c.launch_mass),
    toThrust: num(c.to_thrust),
    launchCost: num(c.launch_cost),
    fastestTurnaround: c.fastest_turnaround ?? null,
  });
  db.insert(rocketConfigs)
    .values({ ...core, ...stats })
    .onConflictDoUpdate({ target: rocketConfigs.id, set: { ...core, ...stats } })
    .run();
  return core.id;
}

function upsertPad(p: Any): number | null {
  if (!p?.id) return null;
  const row = {
    id: p.id as number,
    name: p.name ?? null,
    locationName: p.location?.name ?? null,
    countryCode:
      p.country_code ??
      p.location?.country_code ??
      p.location?.country?.alpha_2_code ??
      null,
    latitude: num(p.latitude),
    longitude: num(p.longitude),
    mapUrl: p.map_url ?? null,
    mapImage: imageUrl(p.map_image),
    totalLaunchCount: num(p.total_launch_count),
  };
  db.insert(pads)
    .values(row)
    .onConflictDoUpdate({ target: pads.id, set: row })
    .run();
  return row.id;
}

export function upsertAstronaut(a: Any): number | null {
  if (!a?.id) return null;
  const nationality =
    typeof a.nationality === "string"
      ? a.nationality
      : Array.isArray(a.nationality)
        ? a.nationality
            .map((n: Any) => n?.nationality_name ?? asName(n))
            .filter(Boolean)
            .join(", ")
        : null;
  const row = {
    id: a.id as number,
    name: (a.name as string) ?? "?",
    status: asName(a.status),
    agencyName: asName(a.agency),
    nationality,
    dateOfBirth: a.date_of_birth ?? null,
    bio: a.bio ?? null,
    profileImageUrl: imageUrl(a.profile_image ?? a.image) ?? a.profile_image_thumbnail ?? null,
    wikiUrl: a.wiki ?? a.wiki_url ?? null,
    inSpace: a.in_space ? 1 : 0,
    flightsCount: num(a.flights_count),
  };
  db.insert(astronauts)
    .values(row)
    .onConflictDoUpdate({ target: astronauts.id, set: row })
    .run();
  return row.id;
}

function replaceMedia(launchId: string, l: Any): void {
  const rows: (typeof launchMedia.$inferInsert)[] = [];
  for (const kind of ["vid", "info"] as const) {
    const urls: Any[] = (kind === "vid" ? l.vid_urls : l.info_urls) ?? [];
    if (!Array.isArray(urls)) continue;
    for (const u of urls) {
      if (!u?.url) continue;
      rows.push({
        launchId,
        kind,
        priority: num(u.priority),
        source: u.source ?? null,
        publisher: u.publisher ?? null,
        title: u.title ?? null,
        description: u.description ?? null,
        url: u.url,
        featureImage: imageUrl(u.feature_image),
        typeName: asName(u.type),
        startTime: u.start_time ?? null,
      });
    }
  }
  db.delete(launchMedia).where(eq(launchMedia.launchId, launchId)).run();
  for (const row of rows) {
    db.insert(launchMedia).values(row).onConflictDoNothing().run();
  }
}

function replaceCrew(launchId: string, l: Any): void {
  const r = l.rocket ?? {};
  const stages: Any[] = Array.isArray(r.spacecraft_stage)
    ? r.spacecraft_stage
    : r.spacecraft_stage
      ? [r.spacecraft_stage]
      : Array.isArray(r.spacecraft_stages)
        ? r.spacecraft_stages
        : [];
  const crew: Any[] = stages.flatMap((s: Any) => s?.launch_crew ?? []);
  if (crew.length === 0) return;
  db.delete(launchCrew).where(eq(launchCrew.launchId, launchId)).run();
  for (const member of crew) {
    const astronautId = upsertAstronaut(member?.astronaut);
    if (!astronautId) continue;
    const role =
      typeof member?.role === "string" ? member.role : (member?.role?.role ?? null);
    db.insert(launchCrew)
      .values({ launchId, astronautId, role })
      .onConflictDoNothing()
      .run();
  }
}

// Ein Launch-Objekt (mode=detailed) vollständig in die DB übernehmen.
// Schutz: niemals neuere Daten mit älteren überschreiben (z.B. wenn der
// veraltete lldev-Backfill nach einem frischen Prod-Sync läuft).
export function upsertLaunch(l: Any): void {
  if (!l?.id) return;
  const existing = db
    .select({ lastUpdated: launches.lastUpdated, net: launches.net })
    .from(launches)
    .where(eq(launches.id, l.id))
    .get();
  if (l.last_updated && existing?.lastUpdated && existing.lastUpdated > l.last_updated) {
    return;
  }
  // Terminverschiebung protokollieren (für Historie + E-Mail-Alarme)
  if (existing && l.net && existing.net && existing.net !== l.net) {
    db.insert(netChanges)
      .values({
        launchId: l.id,
        oldNet: existing.net,
        newNet: l.net,
        detectedAt: new Date().toISOString(),
      })
      .run();
  }
  const providerId = upsertAgency(l.launch_service_provider);
  const rocketConfigId = upsertRocketConfig(l.rocket?.configuration);
  const padId = upsertPad(l.pad);
  const mission = l.mission ?? {};
  const row = {
    id: l.id as string,
    slug: l.slug ?? null,
    name: (l.name as string) ?? "?",
    statusId: num(l.status?.id),
    statusName: asName(l.status),
    statusAbbrev: l.status?.abbrev ?? null,
    statusDescription: l.status?.description ?? null,
    net: l.net ?? null,
    netPrecision: asName(l.net_precision),
    windowStart: l.window_start ?? null,
    windowEnd: l.window_end ?? null,
    imageUrl: imageUrl(l.image),
    providerId,
    providerName: asName(l.launch_service_provider),
    providerType: asName(l.launch_service_provider?.type),
    rocketConfigId,
    padId,
    missionId: num(mission.id),
    missionName: mission.name ?? null,
    missionDescription: mission.description ?? null,
    missionType: mission.type ?? null,
    orbitName: asName(mission.orbit),
    orbitAbbrev: mission.orbit?.abbrev ?? null,
    webcastLive: l.webcast_live ? 1 : 0,
    lastUpdated: l.last_updated ?? null,
  };
  db.insert(launches)
    .values(row)
    .onConflictDoUpdate({ target: launches.id, set: row })
    .run();
  replaceMedia(row.id, l);
  replaceCrew(row.id, l);
}

const LAST_SYNC_KEY = "ll2_last_sync";

// Stündlicher Delta-Sync gegen die Produktions-API:
// nur Starts, die sich seit dem letzten Lauf geändert haben.
export async function syncLaunchDelta(): Promise<RunResult> {
  const prev = getState(LAST_SYNC_KEY);
  // 10 Minuten Überlappung, beim allerersten Lauf 48h zurück
  const since = prev
    ? new Date(new Date(prev).getTime() - 10 * 60 * 1000)
    : new Date(Date.now() - 48 * 60 * 60 * 1000);
  const sinceIso = since.toISOString().slice(0, 19) + "Z";

  let url: string | null =
    `${LL2_PROD}/launches/?last_updated__gte=${encodeURIComponent(sinceIso)}` +
    `&mode=detailed&limit=100&ordering=last_updated`;
  let items = 0;
  let requests = 0;
  const startedAt = new Date().toISOString();

  while (url && requests < 8) {
    const page: Ll2Paged<Any> = await ll2Fetch(url);
    requests++;
    for (const l of page.results) {
      upsertLaunch(l);
      items++;
    }
    url = page.next;
  }
  setState(LAST_SYNC_KEY, startedAt);
  return { items, requests, message: `Delta seit ${sinceIso}` };
}

// Sicherheitsnetz alle 6 Stunden: die nächsten 100 Starts komplett auffrischen
export async function syncUpcomingWindow(): Promise<RunResult> {
  const url = `${LL2_PROD}/launches/upcoming/?mode=detailed&limit=100&hide_recent_previous=false`;
  const page: Ll2Paged<Any> = await ll2Fetch(url);
  for (const l of page.results) upsertLaunch(l);
  return { items: page.results.length, requests: 1 };
}

// Einmaliger Import aller Starts vom unlimitierten Dev-Spiegel (lldev).
// Wird über mehrere Aufrufe fortgesetzt (Offset-Cursor in sync_state).
export async function backfillLaunches(
  onProgress?: (done: number, total: number) => void,
): Promise<RunResult> {
  const CURSOR_KEY = "backfill_launches_offset";
  let offset = Number(getState(CURSOR_KEY) ?? "0");
  let items = 0;
  let requests = 0;
  let total = 0;

  for (;;) {
    const url =
      `${LL2_DEV}/launches/?mode=detailed&limit=100&ordering=net&offset=${offset}`;
    const page: Ll2Paged<Any> = await ll2Fetch(url);
    requests++;
    total = page.count;
    for (const l of page.results) {
      upsertLaunch(l);
      items++;
    }
    offset += page.results.length;
    setState(CURSOR_KEY, String(offset));
    onProgress?.(offset, total);
    if (!page.next || page.results.length === 0) break;
  }
  return { items, requests, message: `Backfill komplett (${offset}/${total})` };
}

// Historien-Backfill über die Produktions-API ("Trickle"):
// Der lldev-Spiegel enthält nur einen kleinen Datenausschnitt, die volle
// Historie (~8.000 Starts) liegt nur auf ll.thespacedevs.com. Jeder Stunden-
// Sync verbraucht dafür sein Restbudget (neueste Vergangenheit zuerst).
// Fester net__lte-Cutoff => stabile Paginierung trotz neuer Starts.
export async function backfillHistoryStep(maxRequests: number): Promise<RunResult> {
  const CUTOFF_KEY = "history_cutoff";
  const OFFSET_KEY = "history_offset";
  const DONE_KEY = "history_done";

  if (getState(DONE_KEY)) {
    return { items: 0, requests: 0, message: "Historie vollständig" };
  }
  let cutoff = getState(CUTOFF_KEY);
  if (!cutoff) {
    cutoff = new Date().toISOString().slice(0, 19) + "Z";
    setState(CUTOFF_KEY, cutoff);
  }
  let offset = Number(getState(OFFSET_KEY) ?? "0");
  let items = 0;
  let requests = 0;
  let total = 0;

  while (requests < maxRequests) {
    const url =
      `${LL2_PROD}/launches/?net__lte=${encodeURIComponent(cutoff)}` +
      `&mode=detailed&limit=100&ordering=-net&offset=${offset}`;
    const page: Ll2Paged<Any> = await ll2Fetch(url);
    requests++;
    total = page.count;
    for (const l of page.results) {
      upsertLaunch(l);
      items++;
    }
    offset += page.results.length;
    setState(OFFSET_KEY, String(offset));
    if (!page.next || page.results.length === 0) {
      setState(DONE_KEY, "1");
      break;
    }
  }
  return {
    items,
    requests,
    message: getState(DONE_KEY)
      ? `Historie vollständig (${offset} Starts)`
      : `Historie: ${offset}/${total}`,
  };
}

// Statistiken für alle Raketen-Konfigurationen und Agenturen vom Dev-Spiegel
// laden (unlimitiert, wird täglich aktualisiert) — füttert den Analyse-Bereich.
export async function refreshStats(): Promise<RunResult> {
  let items = 0;
  let requests = 0;

  let url: string | null = `${LL2_DEV}/launcher_configurations/?mode=detailed&limit=100`;
  while (url) {
    const page: Ll2Paged<Any> = await ll2Fetch(url);
    requests++;
    for (const c of page.results) {
      if (upsertRocketConfig(c)) items++;
    }
    url = page.next;
  }

  url = `${LL2_DEV}/agencies/?mode=detailed&limit=100`;
  while (url) {
    const page: Ll2Paged<Any> = await ll2Fetch(url);
    requests++;
    for (const a of page.results) {
      if (upsertAgency(a)) items++;
    }
    url = page.next;
  }
  return { items, requests };
}

// Astronauten-Verzeichnis vom Dev-Spiegel importieren
export async function backfillAstronauts(
  onProgress?: (done: number, total: number) => void,
): Promise<RunResult> {
  let url: string | null = `${LL2_DEV}/astronauts/?limit=100&ordering=id`;
  let items = 0;
  let requests = 0;
  while (url) {
    const page: Ll2Paged<Any> = await ll2Fetch(url);
    requests++;
    for (const a of page.results) {
      if (upsertAstronaut(a)) items++;
    }
    onProgress?.(items, page.count);
    url = page.next;
  }
  return { items, requests };
}
