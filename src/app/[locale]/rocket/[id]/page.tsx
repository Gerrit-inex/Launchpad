/* eslint-disable @next/next/no-img-element */
import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { launches, rocketConfigs } from "@/db/schema";
import { getUserTimeZone } from "@/lib/tz";
import { getRocketMediaBundle } from "@/lib/media";
import { ensureYouTubeForRocket } from "@/sync/youtube";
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
  const config = db.select().from(rocketConfigs).where(eq(rocketConfigs.id, Number(id))).get();
  if (!config) return { title: "Rocket" };
  const t = await getTranslations({ locale, namespace: "meta" });
  const name = config.fullName ?? config.name;
  return pageMeta({
    locale,
    path: `/rocket/${config.id}`,
    title: name,
    description: t("rocket", { name }),
    image: config.imageUrl,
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

export default async function RocketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const config = db.select().from(rocketConfigs).where(eq(rocketConfigs.id, Number(id))).get();
  if (!config) notFound();

  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("rockets");
  const tLaunch = await getTranslations("launch");

  const rocketLaunches = db
    .select()
    .from(launches)
    .where(eq(launches.rocketConfigId, config.id))
    .orderBy(desc(launches.net))
    .limit(30)
    .all();

  const name = config.fullName ?? config.name;
  await ensureYouTubeForRocket(config.id, name);
  const media = getRocketMediaBundle(config.id, config.name, locale);

  const overview = (
    <div className="space-y-5">
      <div className="flex flex-col gap-6 md:flex-row">
        <div className="flex-1 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Fact label={t("manufacturer")} value={config.manufacturerName} />
            <Fact label={t("family")} value={config.family} />
            <Fact label={t("maidenFlight")} value={config.maidenFlight} />
            <Fact label={t("length")} value={config.length ? `${config.length} m` : null} />
            <Fact label={t("diameter")} value={config.diameter ? `${config.diameter} m` : null} />
            <Fact
              label={t("leo")}
              value={config.leoCapacity ? `${config.leoCapacity.toLocaleString(locale)} kg` : null}
            />
            <Fact
              label={t("gto")}
              value={config.gtoCapacity ? `${config.gtoCapacity.toLocaleString(locale)} kg` : null}
            />
            <Fact label={t("launches")} value={config.launchCount} />
            <Fact label={t("successful")} value={config.successfulLaunches} />
          </div>
          {config.description && (
            <p className="max-w-3xl leading-relaxed text-slate-300">{config.description}</p>
          )}
        </div>
        {config.imageUrl && (
          <img
            src={config.imageUrl}
            alt=""
            className="h-72 w-full rounded-xl object-cover md:w-80"
          />
        )}
      </div>
    </div>
  );

  const launchesTab = (
    <div className="grid gap-3 lg:grid-cols-2">
      {rocketLaunches.map((l) => (
        <LaunchCard key={l.id} launch={l} tz={tz} locale={locale} />
      ))}
    </div>
  );

  return (
    <div>
      <h1 className="mb-1 text-3xl font-bold text-white">{name}</h1>
      <p className="mb-6 text-slate-400">{config.manufacturerName ?? ""}</p>
      <Tabs
        items={[
          { id: "overview", label: tLaunch("overview"), content: overview },
          { id: "launches", label: t("recentLaunches"), content: launchesTab },
          {
            id: "media",
            label: tLaunch("media"),
            content: <MediaSection bundle={media} tz={tz} locale={locale} />,
          },
        ]}
      />
    </div>
  );
}
