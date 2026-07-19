// Client für die YouTube Data API v3 (Key erforderlich, 10.000 Einheiten/Tag,
// eine Suche kostet 100 Einheiten -> Ergebnisse werden in der DB gecacht)

const YT_BASE = "https://www.googleapis.com/youtube/v3";

export const YT_SEARCH_COST = 100;

export interface YtVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string | null;
  publishedAt: string;
}

export function youtubeEnabled(): boolean {
  return Boolean(process.env.YOUTUBE_API_KEY);
}

export interface YtSearchOptions {
  maxResults?: number;
  // Bevorzugt Ergebnisse in dieser Sprache (ISO 639-1, z.B. "de")
  relevanceLanguage?: string;
  regionCode?: string;
  // Nur Videos, die nach diesem Zeitpunkt veröffentlicht wurden (ISO 8601)
  publishedAfter?: string;
}

export async function ytSearch(query: string, opts: YtSearchOptions = {}): Promise<YtVideo[]> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return [];
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: String(opts.maxResults ?? 8),
    order: "relevance",
    safeSearch: "none",
    q: query,
    key,
  });
  if (opts.relevanceLanguage) params.set("relevanceLanguage", opts.relevanceLanguage);
  if (opts.regionCode) params.set("regionCode", opts.regionCode);
  if (opts.publishedAfter) params.set("publishedAfter", opts.publishedAfter);
  const res = await fetch(`${YT_BASE}/search?${params}`, { cache: "no-store" });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`YouTube ${res.status}: ${body.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    items?: {
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        channelTitle?: string;
        publishedAt?: string;
        thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
      };
    }[];
  };
  // Titel kommen HTML-escaped aus der API (&amp;, &#39; ...)
  const decode = (s: string) =>
    s
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#(\d+);/g, (_, c) => String.fromCodePoint(Number(c)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
  return (json.items ?? [])
    .filter((i) => i.id?.videoId && i.snippet)
    .map((i) => ({
      videoId: i.id!.videoId!,
      title: decode(i.snippet!.title ?? ""),
      channelTitle: i.snippet!.channelTitle ?? "",
      thumbnailUrl:
        i.snippet!.thumbnails?.medium?.url ?? i.snippet!.thumbnails?.default?.url ?? null,
      publishedAt: i.snippet!.publishedAt ?? "",
    }));
}

export function ytWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
