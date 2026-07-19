/* eslint-disable @next/next/no-img-element */
import { eq, or } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import {
  astronauts,
  launchCrew,
  launches,
  netChanges,
  pads,
  rocketConfigs,
} from "@/db/schema";
import { asc } from "drizzle-orm";
import { getUserTimeZone } from "@/lib/tz";
import { fmtMonthYear, fmtWeekdayDateTime, isVaguePrecision } from "@/lib/time";
import { getLaunchMediaBundle } from "@/lib/media";
import { ensureYouTubeForLaunch, ensureYouTubeForRocket } from "@/sync/youtube";
import { Link } from "@/i18n/navigation";
import Countdown from "@/components/Countdown";
import StatusBadge from "@/components/StatusBadge";
import Tabs from "@/components/Tabs";
import MediaSection from "@/components/MediaSection";
import { splitLaunchName } from "@/components/LaunchCard";
import { launchEventJsonLd, pageMeta } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function getLaunch(slug: string) {
  return db
    .select()
    .from(launches)
    .where(or(eq(launches.slug, slug), eq(launches.id, slug)))
    .get();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const launch = getLaunch(decodeURIComponent(slug));
  if (!launch) return { title: "Launch" };
  const t = await getTranslations({ locale, namespace: "meta" });
  const { rocket, mission } = splitLaunchName(launch.name);
  return pageMeta({
    locale,
    path: `/launch/${launch.slug ?? launch.id}`,
    title: launch.name,
    description: mission
      ? t("launch", { rocket, mission })
      : t("launchNoMission", { rocket }),
    image: launch.imageUrl,
  });
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-sm text-slate-200">{children}</div>
    </div>
  );
}

export default async function LaunchPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const launch = getLaunch(decodeURIComponent(slug));
  if (!launch) notFound();

  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("launch");
  const tCd = await getTranslations("countdown");
  const tList = await getTranslations("launches");

  const rocket = launch.rocketConfigId
    ? db.select().from(rocketConfigs).where(eq(rocketConfigs.id, launch.rocketConfigId)).get()
    : undefined;
  const pad = launch.padId
    ? db.select().from(pads).where(eq(pads.id, launch.padId)).get()
    : undefined;
  const crew = db
    .select({
      astronaut: astronauts,
      role: launchCrew.role,
    })
    .from(launchCrew)
    .innerJoin(astronauts, eq(astronauts.id, launchCrew.astronautId))
    .where(eq(launchCrew.launchId, launch.id))
    .all();

  const reschedules = db
    .select()
    .from(netChanges)
    .where(eq(netChanges.launchId, launch.id))
    .orderBy(asc(netChanges.id))
    .all();

  // YouTube-Cache für diesen Start/diese Rakete bei Bedarf auffrischen
  await ensureYouTubeForLaunch(launch);
  if (rocket) {
    await ensureYouTubeForRocket(rocket.id, rocket.fullName ?? rocket.name);
  }
  const media = getLaunchMediaBundle(launch, locale, rocket?.fullName ?? rocket?.name);

  const { rocket: rocketName, mission: missionName } = splitLaunchName(launch.name);
  const isFuture = launch.net ? new Date(launch.net).getTime() > Date.now() : false;

  const overview = (
    <div className="space-y-5">
      <div className="flex flex-col gap-6 md:flex-row">
        <div className="flex-1 space-y-4">
          {isFuture && launch.net && (
            <Countdown
              targetIso={launch.net}
              labels={{
                days: tCd("days"),
                hours: tCd("hours"),
                minutes: tCd("minutes"),
                seconds: tCd("seconds"),
                launched: tCd("launched"),
              }}
            />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Fact label={t("net")}>
              {launch.net
                ? isVaguePrecision(launch.netPrecision)
                  ? `${fmtMonthYear(launch.net, tz, locale)} · ${tList("dateTbd")}`
                  : fmtWeekdayDateTime(launch.net, tz, locale)
                : "—"}
            </Fact>
            <Fact label={t("window")}>
              {launch.windowStart && launch.windowEnd
                ? `${fmtWeekdayDateTime(launch.windowStart, tz, locale)} – ${fmtWeekdayDateTime(launch.windowEnd, tz, locale)}`
                : "—"}
            </Fact>
            <Fact label={t("provider")}>{launch.providerName ?? "—"}</Fact>
            <Fact label={t("rocket")}>
              {rocket ? (
                <Link href={`/rocket/${rocket.id}`} className="text-sky-400 hover:underline">
                  {rocket.fullName ?? rocket.name}
                </Link>
              ) : (
                rocketName
              )}
            </Fact>
            <Fact label={t("pad")}>
              {pad ? (
                <>
                  {pad.name}
                  {pad.locationName ? `, ${pad.locationName}` : ""}
                  {pad.mapUrl ? (
                    <>
                      {" · "}
                      <a
                        href={pad.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:underline"
                      >
                        {t("map")}
                      </a>
                    </>
                  ) : null}
                </>
              ) : (
                "—"
              )}
            </Fact>
            <Fact label={t("status")}>
              <StatusBadge abbrev={launch.statusAbbrev} name={launch.statusName} />
              {launch.statusDescription ? (
                <p className="mt-1.5 text-xs text-slate-400">{launch.statusDescription}</p>
              ) : null}
            </Fact>
          </div>
        </div>
        {launch.imageUrl && (
          <img
            src={launch.imageUrl}
            alt=""
            className="h-64 w-full rounded-xl object-cover md:w-96"
          />
        )}
      </div>
      {reschedules.length > 0 && (
        <div className="max-w-3xl rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="text-sm font-semibold text-white">
            🔀 {t("reschedules", { count: reschedules.length })}
          </h3>
          <ol className="mt-2 space-y-1 text-sm text-slate-300">
            {reschedules.map((c) => (
              <li key={c.id}>
                <span className="text-slate-500 line-through">
                  {c.oldNet ? fmtWeekdayDateTime(c.oldNet, tz, locale) : "—"}
                </span>
                {" → "}
                <span>{c.newNet ? fmtWeekdayDateTime(c.newNet, tz, locale) : "—"}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );

  const payload = (
    <div className="max-w-3xl space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Fact label={t("mission")}>{launch.missionName ?? missionName ?? "—"}</Fact>
        <Fact label={t("type")}>{launch.missionType ?? "—"}</Fact>
        <Fact label={t("orbit")}>
          {launch.orbitName ?? "—"}
          {launch.orbitAbbrev ? ` (${launch.orbitAbbrev})` : ""}
        </Fact>
      </div>
      <p className="leading-relaxed text-slate-300">
        {launch.missionDescription ?? t("noDescription")}
      </p>
      {launch.missionId && (
        <Link
          href={`/mission/${launch.missionId}`}
          className="inline-block text-sm text-sky-400 hover:underline"
        >
          {t("toMission")} →
        </Link>
      )}
    </div>
  );

  const crewTab = (
    <div>
      {crew.length === 0 ? (
        <p className="text-slate-400">{t("noCrew")}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {crew.map(({ astronaut, role }) => (
            <Link
              key={astronaut.id}
              href={`/astronaut/${astronaut.id}`}
              className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3 hover:border-sky-700"
            >
              {astronaut.profileImageUrl ? (
                <img
                  src={astronaut.profileImageUrl}
                  alt=""
                  className="h-14 w-14 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-xl">
                  👨‍🚀
                </div>
              )}
              <div>
                <div className="font-semibold text-white">{astronaut.name}</div>
                <div className="text-xs text-slate-400">
                  {role ?? ""}
                  {astronaut.agencyName ? ` · ${astronaut.agencyName}` : ""}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  const mediaTab = (
    <MediaSection
      bundle={media}
      tz={tz}
      locale={locale}
      isLive={Boolean(launch.webcastLive)}
      showRecentRow
    />
  );

  const tabs = [
    { id: "overview", label: t("overview"), content: overview },
    { id: "payload", label: t("payload"), content: payload },
    ...(crew.length > 0 ? [{ id: "crew", label: t("crew"), content: crewTab }] : []),
    { id: "media", label: t("media"), content: mediaTab },
  ];

  const jsonLd = launchEventJsonLd({
    name: launch.name,
    description: launch.missionDescription,
    startDate: launch.net,
    statusAbbrev: launch.statusAbbrev,
    image: launch.imageUrl,
    url: `${siteUrl()}/${locale}/launch/${launch.slug ?? launch.id}`,
    padName: pad?.name ?? null,
    locationName: pad?.locationName ?? null,
    latitude: pad?.latitude ?? null,
    longitude: pad?.longitude ?? null,
    providerName: launch.providerName,
  });

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-white">{rocketName}</h1>
          <StatusBadge abbrev={launch.statusAbbrev} name={launch.statusName} />
          {launch.webcastLive ? (
            <span className="animate-pulse rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white">
              ● LIVE
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-slate-400">
          {missionName ?? ""}
          {missionName && launch.providerName ? " · " : ""}
          {launch.providerName ?? ""}
        </p>
      </div>
      <Tabs items={tabs} />
    </div>
  );
}
