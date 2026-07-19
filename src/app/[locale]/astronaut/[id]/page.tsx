/* eslint-disable @next/next/no-img-element */
import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { astronauts, launchCrew, launches } from "@/db/schema";
import { getNewsOnlyBundle } from "@/lib/media";
import { pageMeta } from "@/lib/seo";
import { getUserTimeZone } from "@/lib/tz";
import { fmtDate } from "@/lib/time";
import LaunchCard from "@/components/LaunchCard";
import Tabs from "@/components/Tabs";
import MediaSection from "@/components/MediaSection";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const astronaut = db.select().from(astronauts).where(eq(astronauts.id, Number(id))).get();
  if (!astronaut) return { title: "Astronaut" };
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMeta({
    locale,
    path: `/astronaut/${astronaut.id}`,
    title: astronaut.name,
    description: t("astronaut", { name: astronaut.name }),
    image: astronaut.profileImageUrl,
  });
}

export default async function AstronautPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const astronaut = db.select().from(astronauts).where(eq(astronauts.id, Number(id))).get();
  if (!astronaut) notFound();

  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("astronauts");
  const tLaunch = await getTranslations("launch");

  const flights = db
    .select({ launch: launches, role: launchCrew.role })
    .from(launchCrew)
    .innerJoin(launches, eq(launches.id, launchCrew.launchId))
    .where(eq(launchCrew.astronautId, astronaut.id))
    .orderBy(desc(launches.net))
    .all();

  const newsBundle = getNewsOnlyBundle(astronaut.name, locale);

  const overview = (
    <div className="flex flex-col gap-6 md:flex-row">
      <div className="flex-1 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            [t("status"), astronaut.status],
            [t("agency"), astronaut.agencyName],
            [t("nationality"), astronaut.nationality],
            [
              t("born"),
              astronaut.dateOfBirth ? fmtDate(astronaut.dateOfBirth, "UTC", locale) : null,
            ],
            [t("flights"), astronaut.flightsCount != null ? String(astronaut.flightsCount) : null],
          ]
            .filter(([, v]) => v)
            .map(([label, value]) => (
              <div key={label} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
                <div className="mt-1 text-sm text-slate-200">{value}</div>
              </div>
            ))}
        </div>
        {astronaut.bio && (
          <p className="max-w-3xl leading-relaxed text-slate-300">{astronaut.bio}</p>
        )}
        {astronaut.wikiUrl && (
          <a
            href={astronaut.wikiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-sm text-sky-400 hover:underline"
          >
            Wikipedia →
          </a>
        )}
      </div>
      {astronaut.profileImageUrl && (
        <img
          src={astronaut.profileImageUrl}
          alt=""
          className="h-80 w-full rounded-xl object-cover object-top md:w-64"
        />
      )}
    </div>
  );

  const missions = (
    <div className="grid gap-3 lg:grid-cols-2">
      {flights.map(({ launch }) => (
        <LaunchCard key={launch.id} launch={launch} tz={tz} locale={locale} />
      ))}
    </div>
  );

  return (
    <div>
      <h1 className="mb-1 text-3xl font-bold text-white">
        {astronaut.name}
        {astronaut.inSpace ? " 🛰️" : ""}
      </h1>
      <p className="mb-6 text-slate-400">{astronaut.agencyName ?? ""}</p>
      <Tabs
        items={[
          { id: "overview", label: tLaunch("overview"), content: overview },
          ...(flights.length > 0
            ? [{ id: "missions", label: t("missions"), content: missions }]
            : []),
          {
            id: "media",
            label: tLaunch("media"),
            content: <MediaSection bundle={newsBundle} tz={tz} locale={locale} />,
          },
        ]}
      />
    </div>
  );
}
