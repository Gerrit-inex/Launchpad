import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { launches } from "@/db/schema";
import { getUserTimeZone } from "@/lib/tz";
import { getLaunchMediaBundle } from "@/lib/media";
import { ensureYouTubeForLaunch } from "@/sync/youtube";
import LaunchCard from "@/components/LaunchCard";
import MediaSection from "@/components/MediaSection";
import Tabs from "@/components/Tabs";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const launch = db
    .select()
    .from(launches)
    .where(eq(launches.missionId, Number(id)))
    .get();
  if (!launch) return { title: "Mission" };
  const t = await getTranslations({ locale, namespace: "meta" });
  const name = launch.missionName ?? launch.name;
  return pageMeta({
    locale,
    path: `/mission/${id}`,
    title: name,
    description: t("mission", { name }),
    image: launch.imageUrl,
  });
}

export default async function MissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const launch = db
    .select()
    .from(launches)
    .where(eq(launches.missionId, Number(id)))
    .get();
  if (!launch) notFound();

  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("mission");
  const tLaunch = await getTranslations("launch");

  await ensureYouTubeForLaunch(launch);
  const media = getLaunchMediaBundle(launch, locale);

  const overview = (
    <div className="max-w-3xl space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
          <div className="text-xs uppercase tracking-wide text-slate-500">{tLaunch("type")}</div>
          <div className="mt-1 text-sm text-slate-200">{launch.missionType ?? "—"}</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
          <div className="text-xs uppercase tracking-wide text-slate-500">{tLaunch("orbit")}</div>
          <div className="mt-1 text-sm text-slate-200">
            {launch.orbitName ?? "—"}
            {launch.orbitAbbrev ? ` (${launch.orbitAbbrev})` : ""}
          </div>
        </div>
      </div>
      <p className="leading-relaxed text-slate-300">
        {launch.missionDescription ?? tLaunch("noDescription")}
      </p>
      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
          {t("launch")}
        </h2>
        <LaunchCard launch={launch} tz={tz} locale={locale} />
      </div>
    </div>
  );

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-widest text-sky-400">{t("title")}</p>
      <h1 className="mb-6 mt-1 text-3xl font-bold text-white">
        {launch.missionName ?? launch.name}
      </h1>
      <Tabs
        items={[
          { id: "overview", label: tLaunch("overview"), content: overview },
          {
            id: "media",
            label: tLaunch("media"),
            content: (
              <MediaSection
                bundle={media}
                tz={tz}
                locale={locale}
                isLive={Boolean(launch.webcastLive)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
