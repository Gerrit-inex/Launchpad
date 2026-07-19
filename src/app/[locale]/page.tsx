/* eslint-disable @next/next/no-img-element */
import { asc, desc, eq, gt, and } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { launchMedia, launches, newsArticles } from "@/db/schema";
import { getUserTimeZone } from "@/lib/tz";
import { fmtDate, fmtWeekdayDateTime } from "@/lib/time";
import { Link } from "@/i18n/navigation";
import Countdown from "@/components/Countdown";
import LaunchCard, { splitLaunchName } from "@/components/LaunchCard";
import StatusBadge from "@/components/StatusBadge";
import { pageMeta, websiteJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMeta({ locale, path: "/", description: t("home") });
}

export default async function HomePage() {
  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("home");
  const tTz = await getTranslations("tz");
  const tCd = await getTranslations("countdown");

  const now = new Date().toISOString();
  const upcoming = db
    .select()
    .from(launches)
    .where(gt(launches.net, now))
    .orderBy(asc(launches.net))
    .limit(9)
    .all();
  const next = upcoming[0];
  const rest = upcoming.slice(1);

  const stream = next
    ? db
        .select()
        .from(launchMedia)
        .where(and(eq(launchMedia.launchId, next.id), eq(launchMedia.kind, "vid")))
        .orderBy(asc(launchMedia.priority))
        .limit(1)
        .get()
    : undefined;

  const news = db
    .select()
    .from(newsArticles)
    .orderBy(desc(newsArticles.publishedAt))
    .limit(5)
    .all();

  return (
    <div className="space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd()) }}
      />
      <p className="text-sm text-slate-400">{tTz("hint", { tz: tz.replaceAll("_", " ") })}</p>

      {next && (
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
          <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center">
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-3">
                <h1 className="text-sm font-semibold uppercase tracking-widest text-sky-400">
                  {t("nextLaunch")}
                </h1>
                <StatusBadge abbrev={next.statusAbbrev} name={next.statusName} />
                {next.webcastLive ? (
                  <span className="animate-pulse rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    ● {t("live")}
                  </span>
                ) : null}
              </div>
              <Link
                href={`/launch/${next.slug ?? next.id}`}
                className="block text-3xl font-bold text-white hover:text-sky-300"
              >
                {splitLaunchName(next.name).rocket}
              </Link>
              <div className="text-slate-300">
                {splitLaunchName(next.name).mission ?? ""}
                {splitLaunchName(next.name).mission && next.providerName ? " · " : ""}
                {next.providerName ?? ""}
              </div>
              <div className="text-lg text-sky-300">
                {next.net ? fmtWeekdayDateTime(next.net, tz, locale) : "—"}
              </div>
              {next.net && (
                <Countdown
                  targetIso={next.net}
                  labels={{
                    days: tCd("days"),
                    hours: tCd("hours"),
                    minutes: tCd("minutes"),
                    seconds: tCd("seconds"),
                    launched: tCd("launched"),
                  }}
                />
              )}
              {stream && (
                <a
                  href={stream.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-500"
                >
                  ▶ {t("watchLive")}
                </a>
              )}
            </div>
            {next.imageUrl && (
              <img
                src={next.imageUrl}
                alt=""
                className="h-56 w-full rounded-xl object-cover md:w-80"
              />
            )}
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">{t("upcoming")}</h2>
          <div className="flex gap-4 text-sm">
            <Link href="/calendar" className="text-sky-400 hover:underline">
              {t("toCalendar")}
            </Link>
            <Link href="/launches" className="text-sky-400 hover:underline">
              {t("viewAll")}
            </Link>
          </div>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {rest.map((l) => (
            <LaunchCard key={l.id} launch={l} tz={tz} locale={locale} />
          ))}
        </div>
      </section>

      {news.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">{t("latestNews")}</h2>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {news.map((n) => (
              <a
                key={n.id}
                href={n.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-sky-700"
              >
                {n.imageUrl ? (
                  <img
                    src={n.imageUrl}
                    alt=""
                    className="mb-3 aspect-video w-full rounded-lg object-cover"
                    loading="lazy"
                  />
                ) : null}
                <div className="line-clamp-2 font-semibold text-white">{n.title}</div>
                <div className="mt-2 text-xs text-slate-500">
                  {n.newsSite}
                  {n.publishedAt ? ` · ${fmtDate(n.publishedAt, tz, locale)}` : ""}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
