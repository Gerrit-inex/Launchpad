// Aggregation der Medien-Reiter gemäß Admin-Einstellungen (/admin):
//   Zeile 1: aktuelle Videos zum Start (Zeitfenster, Sprachpriorität)
//   Zeile 2: Erklärvideos zur Rakete
//   Zeile 3: News — deutsche Feed-Artikel zuerst, dann englische SNAPI-Artikel
// Liest ausschließlich aus der lokalen DB.

import { and, asc, desc, eq, inArray, like, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  articleLaunches,
  feedArticles,
  launchMedia,
  launches,
  newsArticles,
  youtubeVideos,
} from "@/db/schema";
import { getMediaSettings, languageOrder, type MediaSettings } from "@/lib/settings";
import { searchTokens } from "@/sync/youtube";

export interface NewsItem {
  key: string;
  title: string;
  url: string;
  imageUrl: string | null;
  site: string | null;
  summary: string | null;
  publishedAt: string | null;
  lang: "de" | "en";
}

export type Video = typeof youtubeVideos.$inferSelect;

export interface MediaBundle {
  livestreams: (typeof launchMedia.$inferSelect)[];
  infoLinks: (typeof launchMedia.$inferSelect)[];
  recentVideos: Video[]; // Zeile 1
  rocketVideos: Video[]; // Zeile 2
  rocketName: string | null;
  news: NewsItem[]; // Zeile 3
}

function sortByLang<T extends { lang: string; publishedAt: string | null }>(
  items: T[],
  order: ("de" | "en")[],
): T[] {
  const rank = (lang: string) => {
    const i = order.indexOf(lang as "de" | "en");
    return i === -1 ? order.length : i;
  };
  return [...items].sort((a, b) => {
    const r = rank(a.lang) - rank(b.lang);
    if (r !== 0) return r;
    return (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");
  });
}

function videosFor(entityType: string, entityId: string, category: string): Video[] {
  return db
    .select()
    .from(youtubeVideos)
    .where(
      and(
        eq(youtubeVideos.entityType, entityType),
        eq(youtubeVideos.entityId, entityId),
        eq(youtubeVideos.category, category),
      ),
    )
    .all();
}

// Deutsche Feed-Artikel, die zu den Suchbegriffen passen
function feedNewsByTokens(tokens: string[], limit: number): NewsItem[] {
  if (tokens.length === 0) return [];
  const conds: SQL[] = tokens.flatMap((tok) => [
    like(feedArticles.title, `%${tok}%`),
    like(feedArticles.summary, `%${tok}%`),
  ]);
  return db
    .select()
    .from(feedArticles)
    .where(or(...conds))
    .orderBy(desc(feedArticles.publishedAt))
    .limit(limit)
    .all()
    .map((a) => ({
      key: `feed-${a.id}`,
      title: a.title,
      url: a.url,
      imageUrl: a.imageUrl,
      site: a.site,
      summary: a.summary,
      publishedAt: a.publishedAt,
      lang: (a.lang === "de" ? "de" : "en") as "de" | "en",
    }));
}

function snapiToItems(rows: (typeof newsArticles.$inferSelect)[]): NewsItem[] {
  return rows.map((n) => ({
    key: `snapi-${n.id}`,
    title: n.title,
    url: n.url,
    imageUrl: n.imageUrl,
    site: n.newsSite,
    summary: n.summary,
    publishedAt: n.publishedAt,
    lang: "en" as const,
  }));
}

function snapiNewsForLaunchIds(launchIds: string[], limit = 20) {
  if (launchIds.length === 0) return [];
  const links = db
    .select()
    .from(articleLaunches)
    .where(inArray(articleLaunches.launchId, launchIds))
    .all();
  const articleIds = [...new Set(links.map((l) => l.articleId))];
  if (articleIds.length === 0) return [];
  return db
    .select()
    .from(newsArticles)
    .where(inArray(newsArticles.id, articleIds))
    .orderBy(desc(newsArticles.publishedAt))
    .limit(limit)
    .all();
}

function mergeNews(
  german: NewsItem[],
  english: NewsItem[],
  settings: MediaSettings,
  locale: string,
): NewsItem[] {
  const order = languageOrder(settings, locale);
  let items = [...german, ...english];
  if (settings.languageMode === "de-only") items = german;
  if (settings.languageMode === "en-only") items = english;
  const seen = new Set<string>();
  const unique = items.filter((i) => {
    if (seen.has(i.url)) return false;
    seen.add(i.url);
    return true;
  });
  return sortByLang(unique, order).slice(0, settings.news.maxItems);
}

interface LaunchLike {
  id: string;
  name: string;
  net: string | null;
  providerName: string | null;
  missionName: string | null;
  rocketConfigId: number | null;
}

export function getLaunchMediaBundle(
  launch: LaunchLike,
  locale: string,
  rocketName?: string | null,
): MediaBundle {
  const settings = getMediaSettings();
  const order = languageOrder(settings, locale);

  const media = db
    .select()
    .from(launchMedia)
    .where(eq(launchMedia.launchId, launch.id))
    .orderBy(asc(launchMedia.priority))
    .all();

  // Zeile 1: aktuelle Videos (Zeitfenster erneut anwenden — Einstellungen
  // können sich seit dem Cachen geändert haben)
  let recentVideos: Video[] = [];
  if (settings.recent.enabled) {
    recentVideos = videosFor("launch", launch.id, "recent");
    if (launch.net) {
      const cutoff = new Date(
        new Date(launch.net).getTime() - settings.recent.weeksBefore * 7 * 86_400_000,
      ).toISOString();
      recentVideos = recentVideos.filter((v) => (v.publishedAt ?? "") >= cutoff);
    }
    recentVideos = sortByLang(
      recentVideos.map((v) => ({ ...v, lang: v.lang ?? "en" })),
      order,
    );
  }

  // Zeile 2: Erklärvideos zur Rakete
  let rocketVideos: Video[] = [];
  if (settings.explainer.enabled && launch.rocketConfigId) {
    rocketVideos = sortByLang(
      videosFor("rocket", String(launch.rocketConfigId), "explainer"),
      order,
    );
  }

  // Zeile 3: News (deutsch zuerst laut Sprachpriorität)
  let news: NewsItem[] = [];
  if (settings.news.enabled) {
    const tokens = searchTokens(launch.name, launch.providerName, launch.missionName);
    const german = feedNewsByTokens(tokens, settings.news.maxItems);
    let englishRows = snapiNewsForLaunchIds([launch.id], settings.news.maxItems);
    if (englishRows.length === 0 && launch.missionName && launch.missionName.length >= 4) {
      englishRows = db
        .select()
        .from(newsArticles)
        .where(
          or(
            like(newsArticles.title, `%${launch.missionName}%`),
            like(newsArticles.summary, `%${launch.missionName}%`),
          ),
        )
        .orderBy(desc(newsArticles.publishedAt))
        .limit(settings.news.maxItems)
        .all();
    }
    news = mergeNews(german, snapiToItems(englishRows), settings, locale);
  }

  return {
    livestreams: media.filter((m) => m.kind === "vid"),
    infoLinks: media.filter((m) => m.kind === "info"),
    recentVideos,
    rocketVideos,
    rocketName: rocketName ?? null,
    news,
  };
}

export function getRocketMediaBundle(
  rocketConfigId: number,
  rocketName: string,
  locale: string,
): MediaBundle {
  const settings = getMediaSettings();
  const order = languageOrder(settings, locale);

  const rocketVideos = settings.explainer.enabled
    ? sortByLang(videosFor("rocket", String(rocketConfigId), "explainer"), order)
    : [];

  // News über die Starts dieser Rakete + Namenssuche
  const rocketLaunches = db
    .select({ id: launches.id })
    .from(launches)
    .where(eq(launches.rocketConfigId, rocketConfigId))
    .orderBy(desc(launches.net))
    .limit(50)
    .all();

  let news: NewsItem[] = [];
  if (settings.news.enabled) {
    const tokens = searchTokens(rocketName);
    const german = feedNewsByTokens(tokens, settings.news.maxItems);
    const englishRows = snapiNewsForLaunchIds(
      rocketLaunches.map((l) => l.id),
      settings.news.maxItems,
    );
    let english = snapiToItems(englishRows);
    if (english.length < 5 && rocketName.length >= 4) {
      const byName = snapiToItems(
        db
          .select()
          .from(newsArticles)
          .where(like(newsArticles.title, `%${rocketName}%`))
          .orderBy(desc(newsArticles.publishedAt))
          .limit(settings.news.maxItems)
          .all(),
      );
      const seen = new Set(english.map((n) => n.url));
      english = [...english, ...byName.filter((n) => !seen.has(n.url))];
    }
    news = mergeNews(german, english, settings, locale);
  }

  // Livestreams der letzten/nächsten Starts dieser Rakete
  const launchIds = rocketLaunches.slice(0, 10).map((l) => l.id);
  const livestreams =
    launchIds.length > 0
      ? db
          .select()
          .from(launchMedia)
          .where(and(inArray(launchMedia.launchId, launchIds), eq(launchMedia.kind, "vid")))
          .limit(10)
          .all()
      : [];

  return {
    livestreams,
    infoLinks: [],
    recentVideos: [],
    rocketVideos,
    rocketName,
    news,
  };
}

// Für Astronauten-Seiten: nur News per Namenssuche (de-Feeds + SNAPI)
export function getNewsOnlyBundle(name: string, locale: string): MediaBundle {
  const settings = getMediaSettings();
  const tokens = searchTokens(name);
  const german = feedNewsByTokens(tokens, settings.news.maxItems);
  const english =
    name.length >= 4
      ? snapiToItems(
          db
            .select()
            .from(newsArticles)
            .where(
              or(
                like(newsArticles.title, `%${name}%`),
                like(newsArticles.summary, `%${name}%`),
              ),
            )
            .orderBy(desc(newsArticles.publishedAt))
            .limit(settings.news.maxItems)
            .all(),
        )
      : [];
  return {
    livestreams: [],
    infoLinks: [],
    recentVideos: [],
    rocketVideos: [],
    rocketName: null,
    news: mergeNews(german, english, settings, locale),
  };
}
