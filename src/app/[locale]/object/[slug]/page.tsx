import { and, desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { spaceObjects, youtubeVideos } from "@/db/schema";
import { getUserTimeZone } from "@/lib/tz";
import { fmtDate, fmtDateTime } from "@/lib/time";
import { pageMeta } from "@/lib/seo";
import { getNewsOnlyBundle } from "@/lib/media";
import { ensureYouTubeForObject } from "@/sync/youtube";
import { languageOrder, getMediaSettings } from "@/lib/settings";
import Tabs from "@/components/Tabs";
import MediaSection from "@/components/MediaSection";

export const dynamic = "force-dynamic";

const TYPE_EMOJI: Record<string, string> = {
  telescope: "🔭",
  station: "🛰️",
  probe: "🛸",
  satellite: "📡",
  constellation: "✨",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const obj = db.select().from(spaceObjects).where(eq(spaceObjects.slug, slug)).get();
  if (!obj) return { title: "Object" };
  const t = await getTranslations({ locale, namespace: "objects" });
  return pageMeta({
    locale,
    path: `/object/${obj.slug}`,
    title: obj.name,
    description: t("metaOne", { name: obj.name }),
  });
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-sm text-slate-200">{value}</div>
    </div>
  );
}

export default async function ObjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const obj = db.select().from(spaceObjects).where(eq(spaceObjects.slug, slug)).get();
  if (!obj) notFound();

  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("objects");
  const tLaunch = await getTranslations("launch");
  const nf = new Intl.NumberFormat(locale);

  await ensureYouTubeForObject(obj.slug, obj.name);
  const videos = db
    .select()
    .from(youtubeVideos)
    .where(and(eq(youtubeVideos.entityType, "object"), eq(youtubeVideos.entityId, obj.slug)))
    .orderBy(desc(youtubeVideos.publishedAt))
    .all();
  const order = languageOrder(getMediaSettings(), locale);
  const sortedVideos = [...videos].sort((a, b) => {
    const rank = (lang: string) => {
      const i = order.indexOf(lang as "de" | "en");
      return i === -1 ? order.length : i;
    };
    return rank(a.lang) - rank(b.lang) || (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");
  });
  const newsBundle = getNewsOnlyBundle(obj.name, locale);
  const mediaBundle = { ...newsBundle, recentVideos: sortedVideos };

  const wiki = locale === "de" ? (obj.wikiDe ?? obj.wikiEn) : (obj.wikiEn ?? obj.wikiDe);

  const overview = (
    <div className="max-w-3xl space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Fact label={t("status")} value={obj.status === "active" ? t("active") : t("retired")} />
        <Fact label={t("agency")} value={obj.agencyName} />
        <Fact
          label={t("launchDate")}
          value={obj.launchDate ? fmtDate(obj.launchDate, "UTC", locale) : null}
        />
        <Fact label={t("orbit")} value={locale === "de" ? obj.orbitDe : obj.orbitEn} />
        <Fact label={t("noradId")} value={obj.noradId} />
        <Fact label={t("cospar")} value={obj.cospar} />
      </div>

      <p className="leading-relaxed text-slate-300">
        {locale === "de" ? obj.descriptionDe : obj.descriptionEn}
      </p>

      {obj.periodMinutes && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
            {t("liveOrbit")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Fact
              label={t("perigee")}
              value={obj.perigeeKm != null ? `${nf.format(obj.perigeeKm)} km` : null}
            />
            <Fact
              label={t("apogee")}
              value={obj.apogeeKm != null ? `${nf.format(obj.apogeeKm)} km` : null}
            />
            <Fact
              label={t("inclination")}
              value={obj.inclination != null ? `${obj.inclination.toFixed(2)}°` : null}
            />
            <Fact label={t("period")} value={t("periodValue", { min: nf.format(obj.periodMinutes) })} />
          </div>
          {obj.orbitUpdatedAt && obj.noradId && (
            <p className="mt-2 text-xs text-slate-500">
              {t("orbitUpdated", {
                norad: obj.noradId,
                date: fmtDateTime(obj.orbitUpdatedAt, tz, locale),
              })}
            </p>
          )}
        </div>
      )}

      {wiki && (
        <a
          href={wiki}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-sm text-sky-400 hover:underline"
        >
          {t("wiki")} →
        </a>
      )}
    </div>
  );

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-widest text-sky-400">
        {TYPE_EMOJI[obj.type]} {t(`typeOne.${obj.type}` as "typeOne.telescope")}
      </p>
      <h1 className="mb-6 mt-1 text-3xl font-bold text-white">{obj.name}</h1>
      <Tabs
        items={[
          { id: "overview", label: tLaunch("overview"), content: overview },
          {
            id: "media",
            label: tLaunch("media"),
            content: <MediaSection bundle={mediaBundle} tz={tz} locale={locale} showRecentRow />,
          },
        ]}
      />
    </div>
  );
}
