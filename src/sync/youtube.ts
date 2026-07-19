// YouTube-Sync mit Quota-Schutz und konfigurierbarer Medien-Zusammenstellung:
// - Zeile 1 "recent": aktuelle Videos zum Start (publishedAfter = net - N Wochen)
// - Zeile 2 "explainer": Erklärvideos zur Rakete (langer Cache)
// - Suche je Sprache (de/en) laut Einstellungen, Ergebnisse mit Sprach-Bucket
// - hartes Tagesbudget (9.000 von 10.000 Einheiten), Cache je Entität

import { and, asc, eq, gt, max } from "drizzle-orm";
import { db } from "@/db";
import { launches, rocketConfigs, youtubeVideos } from "@/db/schema";
import { YT_SEARCH_COST, youtubeEnabled, ytSearch, type YtVideo } from "@/lib/youtube";
import { getMediaSettings, type MediaSettings } from "@/lib/settings";
import { getState, setState, type RunResult } from "./state";

const DAILY_BUDGET = 9000;
const RECENT_REFRESH_MS = 12 * 60 * 60 * 1000;

function budgetKey(): string {
  return `yt_units_${new Date().toISOString().slice(0, 10)}`;
}

function unitsUsedToday(): number {
  return Number(getState(budgetKey()) ?? "0");
}

function addUnits(n: number): void {
  setState(budgetKey(), String(unitsUsedToday() + n));
}

// Suchanfrage & Relevanz-Tokens aus Launch-Name ("Rakete | Mission") + Anbieter.
// Ohne Filter liefert die YouTube-Suche bei rohen API-Namen oft irrelevante Shorts.
const GENERIC_WORDS = new Set([
  "launch", "block", "group", "flight", "demo", "mission", "maiden",
  "unknown", "payload", "rocket", "test", "others", "rakete", "raketenstart",
]);

export function searchTokens(...parts: (string | null | undefined)[]): string[] {
  const tokens = new Set<string>();
  for (const part of parts) {
    for (const word of (part ?? "").toLowerCase().split(/[^a-z0-9]+/)) {
      if (word.length >= 4 && !GENERIC_WORDS.has(word) && !/^\d+$/.test(word)) {
        tokens.add(word);
      }
    }
  }
  return [...tokens];
}

export function launchSearchQuery(name: string, provider?: string | null): string {
  return `${name.replace(/\s*\|\s*/g, " ")} ${provider ?? ""}`.trim();
}

function lastFetched(entityType: string, entityId: string): number {
  const row = db
    .select({ latest: max(youtubeVideos.fetchedAt) })
    .from(youtubeVideos)
    .where(
      and(eq(youtubeVideos.entityType, entityType), eq(youtubeVideos.entityId, entityId)),
    )
    .get();
  return row?.latest ? new Date(row.latest).getTime() : 0;
}

// Die YouTube-Suche mit relevanceLanguage=de liefert auch englische Videos.
// Heuristik am Titel korrigiert den Sprach-Bucket für die Anzeige-Reihenfolge.
const GERMAN_HINTS =
  /[äöüßÄÖÜ]|\b(der|die|das|und|mit|für|zum|zur|von|beim|nicht|wird|wieder|erste[rn]?|neue[rn]?|erklärt|deutsch|ein[ems]?|eine[rn]?|aber|muss|kann|soll|jetzt|heute|warum|wie(so)?|alles|rakete[n]?|triebwerk|flug|ziel|startet|geschafft)\b/i;

export function detectLang(title: string, requested: "de" | "en"): "de" | "en" {
  if (GERMAN_HINTS.test(title)) return "de";
  return requested === "de" ? "en" : requested;
}

interface RefreshOptions {
  category: "recent" | "explainer";
  queries: { q: string; lang: "de" | "en" }[]; // in Prioritätsreihenfolge
  tokens: string[];
  refreshMs: number;
  publishedAfter?: string;
}

async function refreshEntity(
  entityType: "launch" | "rocket" | "object",
  entityId: string,
  opts: RefreshOptions,
): Promise<boolean> {
  if (opts.queries.length === 0) return false;
  if (Date.now() - lastFetched(entityType, entityId) < opts.refreshMs) return false;
  if (unitsUsedToday() + opts.queries.length * YT_SEARCH_COST > DAILY_BUDGET) return false;

  const merged = new Map<string, YtVideo & { lang: "de" | "en" }>();
  for (const { q, lang } of opts.queries) {
    const found = await ytSearch(q, {
      maxResults: 8,
      relevanceLanguage: lang,
      regionCode: lang === "de" ? "DE" : "US",
      publishedAfter: opts.publishedAfter,
    });
    addUnits(YT_SEARCH_COST);
    for (const v of found) {
      const title = v.title.toLowerCase();
      // Nur Treffer behalten, deren Titel einen relevanten Begriff enthält
      if (opts.tokens.length > 0 && !opts.tokens.some((tok) => title.includes(tok))) {
        continue;
      }
      if (!merged.has(v.videoId)) {
        merged.set(v.videoId, { ...v, lang: detectLang(v.title, lang) });
      }
    }
  }

  const fetchedAt = new Date().toISOString();
  db.delete(youtubeVideos)
    .where(
      and(eq(youtubeVideos.entityType, entityType), eq(youtubeVideos.entityId, entityId)),
    )
    .run();
  for (const v of merged.values()) {
    db.insert(youtubeVideos)
      .values({
        videoId: v.videoId,
        entityType,
        entityId,
        category: opts.category,
        lang: v.lang,
        title: v.title,
        channelTitle: v.channelTitle,
        thumbnailUrl: v.thumbnailUrl,
        publishedAt: v.publishedAt,
        fetchedAt,
      })
      .onConflictDoNothing()
      .run();
  }
  return true;
}

function recentQueries(
  settings: MediaSettings,
  name: string,
  provider: string | null,
): { q: string; lang: "de" | "en" }[] {
  const base = launchSearchQuery(name, provider);
  const queries: { q: string; lang: "de" | "en" }[] = [];
  if (settings.languageMode !== "en-only") {
    queries.push({ q: `${base} ${settings.recent.querySuffixDe}`.trim(), lang: "de" });
  }
  if (settings.languageMode !== "de-only") {
    queries.push({ q: `${base} ${settings.recent.querySuffixEn}`.trim(), lang: "en" });
  }
  return queries;
}

function explainerQueries(
  settings: MediaSettings,
  rocketName: string,
): { q: string; lang: "de" | "en" }[] {
  const queries: { q: string; lang: "de" | "en" }[] = [];
  if (settings.languageMode !== "en-only") {
    queries.push({ q: settings.explainer.queryDe.replaceAll("{rakete}", rocketName), lang: "de" });
  }
  if (settings.languageMode !== "de-only") {
    queries.push({ q: settings.explainer.queryEn.replaceAll("{rocket}", rocketName), lang: "en" });
  }
  return queries;
}

function publishedAfterFor(settings: MediaSettings, net: string | null): string | undefined {
  if (!net) return undefined;
  const ms = new Date(net).getTime() - settings.recent.weeksBefore * 7 * 86_400_000;
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
}

export async function syncYouTube(): Promise<RunResult> {
  if (!youtubeEnabled()) {
    return { items: 0, requests: 0, message: "YOUTUBE_API_KEY fehlt — übersprungen" };
  }
  const settings = getMediaSettings();
  const now = new Date().toISOString();
  const upcoming = db
    .select()
    .from(launches)
    .where(gt(launches.net, now))
    .orderBy(asc(launches.net))
    .limit(10)
    .all();

  let searches = 0;
  const rocketIds = new Set<number>();

  for (const l of upcoming) {
    if (settings.recent.enabled) {
      const refreshed = await refreshEntity("launch", l.id, {
        category: "recent",
        queries: recentQueries(settings, l.name, l.providerName),
        tokens: searchTokens(l.name, l.providerName),
        refreshMs: RECENT_REFRESH_MS,
        publishedAfter: publishedAfterFor(settings, l.net),
      });
      if (refreshed) searches++;
    }
    if (l.rocketConfigId) rocketIds.add(l.rocketConfigId);
  }

  if (settings.explainer.enabled) {
    for (const id of [...rocketIds].slice(0, 5)) {
      const config = db.select().from(rocketConfigs).where(eq(rocketConfigs.id, id)).get();
      if (!config) continue;
      const name = config.fullName ?? config.name;
      const refreshed = await refreshEntity("rocket", String(id), {
        category: "explainer",
        queries: explainerQueries(settings, name),
        tokens: searchTokens(name),
        refreshMs: settings.explainer.cacheDays * 86_400_000,
      });
      if (refreshed) searches++;
    }
  }
  return {
    items: searches,
    requests: searches,
    message: `Quota heute: ${unitsUsedToday()}/${DAILY_BUDGET}`,
  };
}

// On-Demand-Refresh für Detailseiten (z.B. vergangene Starts beim ersten Aufruf)
export async function ensureYouTubeForLaunch(launch: {
  id: string;
  name: string;
  providerName: string | null;
  net: string | null;
}): Promise<void> {
  if (!youtubeEnabled()) return;
  const settings = getMediaSettings();
  if (!settings.recent.enabled) return;
  try {
    await refreshEntity("launch", launch.id, {
      category: "recent",
      queries: recentQueries(settings, launch.name, launch.providerName),
      tokens: searchTokens(launch.name, launch.providerName),
      refreshMs: RECENT_REFRESH_MS,
      publishedAfter: publishedAfterFor(settings, launch.net),
    });
  } catch (err) {
    console.error("[youtube:on-demand]", err);
  }
}

// Für Raumfahrt-Objekte (Teleskope, Stationen, Sonden): Doku-/Erklärvideos
export async function ensureYouTubeForObject(slug: string, name: string): Promise<void> {
  if (!youtubeEnabled()) return;
  const settings = getMediaSettings();
  const queries: { q: string; lang: "de" | "en" }[] = [];
  if (settings.languageMode !== "en-only") {
    queries.push({ q: `${name} Doku erklärt`, lang: "de" });
  }
  if (settings.languageMode !== "de-only") {
    queries.push({ q: `${name} documentary explained`, lang: "en" });
  }
  try {
    await refreshEntity("object", slug, {
      category: "explainer",
      queries,
      tokens: searchTokens(name),
      refreshMs: settings.explainer.cacheDays * 86_400_000,
    });
  } catch (err) {
    console.error("[youtube:on-demand]", err);
  }
}

export async function ensureYouTubeForRocket(rocketConfigId: number, rocketName: string): Promise<void> {
  if (!youtubeEnabled()) return;
  const settings = getMediaSettings();
  if (!settings.explainer.enabled) return;
  try {
    await refreshEntity("rocket", String(rocketConfigId), {
      category: "explainer",
      queries: explainerQueries(settings, rocketName),
      tokens: searchTokens(rocketName),
      refreshMs: settings.explainer.cacheDays * 86_400_000,
    });
  } catch (err) {
    console.error("[youtube:on-demand]", err);
  }
}
