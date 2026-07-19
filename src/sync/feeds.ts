// Sync konfigurierbarer RSS-Feeds (v.a. deutschsprachige Raumfahrt-News).
// Minimaler RSS/Atom-Parser ohne Zusatz-Dependency.

import { db } from "@/db";
import { feedArticles } from "@/db/schema";
import { getMediaSettings } from "@/lib/settings";
import type { RunResult } from "./state";

function decodeEntities(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .trim();
}

function stripHtml(s: string): string {
  return decodeEntities(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"));
  return m ? decodeEntities(m[1]) : null;
}

function attr(block: string, tagName: string, attrName: string): string | null {
  const m = block.match(new RegExp(`<${tagName}[^>]*${attrName}="([^"]+)"`, "i"));
  return m ? decodeEntities(m[1]) : null;
}

interface FeedItem {
  guid: string;
  title: string;
  url: string;
  summary: string | null;
  imageUrl: string | null;
  publishedAt: string | null;
}

function parseFeed(xml: string): { site: string | null; items: FeedItem[] } {
  const site = tag(xml.split(/<item[\s>]/i)[0] ?? xml, "title");
  const items: FeedItem[] = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  for (const block of blocks) {
    const title = tag(block, "title");
    const url = tag(block, "link") ?? attr(block, "link", "href");
    if (!title || !url) continue;
    const pub = tag(block, "pubDate") ?? tag(block, "dc:date") ?? tag(block, "published");
    let publishedAt: string | null = null;
    if (pub) {
      const d = new Date(pub);
      if (!Number.isNaN(d.getTime())) publishedAt = d.toISOString();
    }
    const rawSummary = tag(block, "description") ?? tag(block, "content:encoded");
    items.push({
      guid: tag(block, "guid") ?? url,
      title: stripHtml(title),
      url: url.trim(),
      summary: rawSummary ? stripHtml(rawSummary).slice(0, 400) : null,
      imageUrl:
        attr(block, "enclosure", "url") ??
        attr(block, "media:content", "url") ??
        attr(block, "media:thumbnail", "url"),
      publishedAt,
    });
  }
  return { site: site ? stripHtml(site) : null, items };
}

export async function syncFeeds(): Promise<RunResult> {
  const settings = getMediaSettings();
  if (!settings.news.enabled || settings.news.feeds.length === 0) {
    return { items: 0, requests: 0, message: "keine Feeds konfiguriert" };
  }
  let items = 0;
  let requests = 0;
  const errors: string[] = [];
  const fetchedAt = new Date().toISOString();

  for (const feedUrl of settings.news.feeds) {
    try {
      const res = await fetch(feedUrl, {
        headers: { "User-Agent": "Launchpad/1.0 (RSS-Reader)" },
        cache: "no-store",
      });
      requests++;
      if (!res.ok) {
        errors.push(`${feedUrl}: HTTP ${res.status}`);
        continue;
      }
      const { site, items: parsed } = parseFeed(await res.text());
      for (const item of parsed) {
        const row = {
          guid: item.guid,
          title: item.title,
          url: item.url,
          summary: item.summary,
          imageUrl: item.imageUrl,
          site: site ?? new URL(feedUrl).hostname,
          lang: "de",
          publishedAt: item.publishedAt,
          fetchedAt,
        };
        db.insert(feedArticles)
          .values(row)
          .onConflictDoUpdate({ target: feedArticles.guid, set: row })
          .run();
        items++;
      }
    } catch (err) {
      errors.push(`${feedUrl}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return {
    items,
    requests,
    message: errors.length > 0 ? `Fehler: ${errors.join("; ")}` : undefined,
  };
}
