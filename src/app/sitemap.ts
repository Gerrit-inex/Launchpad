import type { MetadataRoute } from "next";

// Zur Laufzeit erzeugen: liest DOMAIN/SITE_URL aus der Umgebung und
// nimmt neue Starts aus der Datenbank sofort mit
export const dynamic = "force-dynamic";
import { desc, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { astronauts, launches, rocketConfigs, spaceObjects } from "@/db/schema";
import { siteUrl } from "@/lib/site";
import { routing } from "@/i18n/routing";

// Dynamische Sitemap aus der Datenbank: statische Seiten, alle Starts,
// Raketen und Astronauten — jeweils in beiden Sprachen.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const entries: MetadataRoute.Sitemap = [];

  const add = (
    path: string,
    opts: {
      lastModified?: string | null;
      changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"];
      priority?: number;
    } = {},
  ) => {
    for (const locale of routing.locales) {
      entries.push({
        url: `${base}/${locale}${path}`,
        ...(opts.lastModified ? { lastModified: new Date(opts.lastModified) } : {}),
        changeFrequency: opts.changeFrequency ?? "weekly",
        priority: opts.priority ?? 0.5,
        alternates: {
          languages: Object.fromEntries(
            routing.locales.map((l) => [l, `${base}/${l}${path}`]),
          ),
        },
      });
    }
  };

  add("", { changeFrequency: "hourly", priority: 1 });
  add("/calendar", { changeFrequency: "daily", priority: 0.9 });
  add("/launches", { changeFrequency: "hourly", priority: 0.9 });
  add("/rockets", { changeFrequency: "weekly", priority: 0.7 });
  add("/analysis", { changeFrequency: "weekly", priority: 0.7 });
  add("/objects", { changeFrequency: "weekly", priority: 0.7 });
  add("/astronauts", { changeFrequency: "weekly", priority: 0.6 });

  for (const o of db.select({ slug: spaceObjects.slug }).from(spaceObjects).all()) {
    add(`/object/${o.slug}`, { changeFrequency: "weekly", priority: 0.6 });
  }

  const now = Date.now();
  const allLaunches = db
    .select({
      slug: launches.slug,
      id: launches.id,
      net: launches.net,
      lastUpdated: launches.lastUpdated,
    })
    .from(launches)
    .orderBy(desc(launches.net))
    .all();
  for (const l of allLaunches) {
    const upcoming = l.net ? new Date(l.net).getTime() > now : false;
    add(`/launch/${l.slug ?? l.id}`, {
      lastModified: l.lastUpdated,
      changeFrequency: upcoming ? "hourly" : "monthly",
      priority: upcoming ? 0.8 : 0.4,
    });
  }

  const rockets = db.select({ id: rocketConfigs.id }).from(rocketConfigs).all();
  for (const r of rockets) {
    add(`/rocket/${r.id}`, { changeFrequency: "weekly", priority: 0.6 });
  }

  const people = db
    .select({ id: astronauts.id })
    .from(astronauts)
    .where(isNotNull(astronauts.name))
    .all();
  for (const a of people) {
    add(`/astronaut/${a.id}`, { changeFrequency: "monthly", priority: 0.4 });
  }

  return entries;
}
