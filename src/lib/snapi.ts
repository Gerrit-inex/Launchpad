// Client für die Spaceflight News API v4 (The Space Devs) — frei, kein Key

export const SNAPI_BASE = "https://api.spaceflightnewsapi.net/v4";

export interface SnapiArticle {
  id: number;
  title: string;
  url: string;
  image_url: string | null;
  news_site: string | null;
  summary: string | null;
  published_at: string;
  updated_at: string;
  featured: boolean;
  launches: { launch_id: string; provider: string }[];
  events: { event_id: number; provider: string }[];
}

export interface SnapiPaged {
  count: number;
  next: string | null;
  previous: string | null;
  results: SnapiArticle[];
}

export async function snapiFetch(url: string): Promise<SnapiPaged> {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`SNAPI ${res.status} für ${url}`);
  return (await res.json()) as SnapiPaged;
}

export function articlesUrl(params: Record<string, string>): string {
  const q = new URLSearchParams(params);
  return `${SNAPI_BASE}/articles/?${q}`;
}
