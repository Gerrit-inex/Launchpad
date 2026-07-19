/* eslint-disable @next/next/no-img-element */
import { getTranslations } from "next-intl/server";
import type { MediaBundle, Video } from "@/lib/media";
import { youtubeEnabled, ytWatchUrl } from "@/lib/youtube";
import { fmtDate } from "@/lib/time";

function LangBadge({ lang }: { lang: string }) {
  return (
    <span className="rounded border border-slate-700 px-1 text-[9px] font-semibold uppercase text-slate-400">
      {lang}
    </span>
  );
}

function VideoGrid({ videos, tz, locale }: { videos: Video[]; tz: string; locale: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {videos.map((v) => (
        <a
          key={`${v.videoId}-${v.entityId}`}
          href={ytWatchUrl(v.videoId)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-slate-800 bg-slate-900/60 p-2 hover:border-sky-700"
        >
          {v.thumbnailUrl ? (
            <img
              src={v.thumbnailUrl}
              alt=""
              className="aspect-video w-full rounded object-cover"
              loading="lazy"
            />
          ) : null}
          <div className="mt-2 line-clamp-2 text-sm font-medium text-white">{v.title}</div>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
            <LangBadge lang={v.lang} />
            <span className="truncate">{v.channelTitle}</span>
            {v.publishedAt ? <span>· {fmtDate(v.publishedAt, tz, locale)}</span> : null}
          </div>
        </a>
      ))}
    </div>
  );
}

// Medien-Reiter: Livestreams, dann die konfigurierbaren Zeilen
// (1: aktuelle Videos, 2: Erklärvideos zur Rakete, 3: News de->en)
export default async function MediaSection({
  bundle,
  tz,
  locale,
  isLive,
  showRecentRow = false,
}: {
  bundle: MediaBundle;
  tz: string;
  locale: string;
  isLive?: boolean;
  // Zeile 1 auch anzeigen, wenn leer (mit Hinweis) — für Launch-Seiten
  showRecentRow?: boolean;
}) {
  const t = await getTranslations("media");
  const empty =
    bundle.livestreams.length === 0 &&
    bundle.recentVideos.length === 0 &&
    bundle.rocketVideos.length === 0 &&
    bundle.news.length === 0 &&
    bundle.infoLinks.length === 0;

  if (empty && !showRecentRow) {
    return <p className="text-slate-400">{t("empty")}</p>;
  }

  return (
    <div className="space-y-8">
      {bundle.livestreams.length > 0 && (
        <section>
          <h3 className="mb-3 text-lg font-semibold text-white">
            📡 {t("livestreams")}
            {isLive ? (
              <span className="ml-2 animate-pulse rounded-full bg-red-600 px-2 py-0.5 align-middle text-[10px] font-bold text-white">
                ● {t("live")}
              </span>
            ) : null}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {bundle.livestreams.map((m) => (
              <a
                key={m.id}
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3 hover:border-red-700"
              >
                {m.featureImage ? (
                  <img
                    src={m.featureImage}
                    alt=""
                    className="h-16 w-28 shrink-0 rounded object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded bg-slate-800 text-xl">
                    ▶
                  </div>
                )}
                <div className="min-w-0">
                  <div className="line-clamp-2 text-sm font-semibold text-white">
                    {m.title ?? m.url}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {m.publisher ?? m.source ?? ""}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {(bundle.recentVideos.length > 0 || showRecentRow) && (
        <section>
          <h3 className="mb-3 text-lg font-semibold text-white">🎬 {t("recentVideos")}</h3>
          {bundle.recentVideos.length > 0 ? (
            <VideoGrid videos={bundle.recentVideos} tz={tz} locale={locale} />
          ) : (
            <p className="text-sm text-slate-500">
              {youtubeEnabled() ? t("noRecent") : t("noKey")}
            </p>
          )}
        </section>
      )}

      {bundle.rocketVideos.length > 0 && (
        <section>
          <h3 className="mb-3 text-lg font-semibold text-white">
            🚀 {t("rocketVideos", { rocket: bundle.rocketName ?? "—" })}
          </h3>
          <VideoGrid videos={bundle.rocketVideos} tz={tz} locale={locale} />
        </section>
      )}

      {bundle.news.length > 0 && (
        <section>
          <h3 className="mb-3 text-lg font-semibold text-white">📰 {t("news")}</h3>
          <div className="space-y-3">
            {bundle.news.map((n) => (
              <a
                key={n.key}
                href={n.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3 hover:border-sky-700"
              >
                {n.imageUrl ? (
                  <img
                    src={n.imageUrl}
                    alt=""
                    className="hidden h-20 w-32 shrink-0 rounded object-cover sm:block"
                    loading="lazy"
                  />
                ) : null}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{n.title}</span>
                    <LangBadge lang={n.lang} />
                  </div>
                  {n.summary ? (
                    <p className="mt-1 line-clamp-2 text-sm text-slate-400">{n.summary}</p>
                  ) : null}
                  <div className="mt-1 text-xs text-slate-500">
                    {n.site}
                    {n.publishedAt ? ` · ${fmtDate(n.publishedAt, tz, locale)}` : ""}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {bundle.infoLinks.length > 0 && (
        <section>
          <h3 className="mb-3 text-lg font-semibold text-white">🔗 {t("links")}</h3>
          <ul className="space-y-1.5">
            {bundle.infoLinks.map((m) => (
              <li key={m.id}>
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-sky-400 hover:underline"
                >
                  {m.title ?? m.url}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
