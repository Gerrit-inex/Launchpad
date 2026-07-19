// Sync der Spaceflight News API (SNAPI v4).
// Artikel werden inkl. ihrer Launch-Verknüpfungen (LL2-IDs) gespeichert.

import { db } from "@/db";
import { articleLaunches, newsArticles } from "@/db/schema";
import { articlesUrl, snapiFetch, type SnapiArticle } from "@/lib/snapi";
import { getState, setState, type RunResult } from "./state";

const CURSOR_KEY = "snapi_last_published";

function upsertArticle(a: SnapiArticle): void {
  const row = {
    id: a.id,
    title: a.title,
    url: a.url,
    imageUrl: a.image_url ?? null,
    newsSite: a.news_site ?? null,
    summary: a.summary ?? null,
    publishedAt: a.published_at ?? null,
    updatedAt: a.updated_at ?? null,
    featured: a.featured ? 1 : 0,
  };
  db.insert(newsArticles)
    .values(row)
    .onConflictDoUpdate({ target: newsArticles.id, set: row })
    .run();
  for (const l of a.launches ?? []) {
    if (!l?.launch_id) continue;
    db.insert(articleLaunches)
      .values({ articleId: a.id, launchId: l.launch_id })
      .onConflictDoNothing()
      .run();
  }
}

export async function syncNews(): Promise<RunResult> {
  const cursor = getState(CURSOR_KEY);
  // Erster Lauf: die letzten 500 Artikel; danach nur Neues seit Cursor
  const maxPages = cursor ? 5 : 5;
  let url: string | null = cursor
    ? articlesUrl({
        limit: "100",
        ordering: "-published_at",
        published_at_gte: cursor,
      })
    : articlesUrl({ limit: "100", ordering: "-published_at" });

  let items = 0;
  let requests = 0;
  let newest: string | null = cursor;

  while (url && requests < maxPages) {
    const page = await snapiFetch(url);
    requests++;
    for (const a of page.results) {
      upsertArticle(a);
      items++;
      if (!newest || a.published_at > newest) newest = a.published_at;
    }
    url = page.next;
  }
  if (newest) setState(CURSOR_KEY, newest);
  return { items, requests };
}
