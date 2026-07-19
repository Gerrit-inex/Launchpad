/* eslint-disable @next/next/no-img-element */
import { count, desc, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { db } from "@/db";
import { launches, rocketConfigs } from "@/db/schema";
import { Link } from "@/i18n/navigation";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const tR = await getTranslations({ locale, namespace: "rockets" });
  return pageMeta({
    locale,
    path: "/rockets",
    title: tR("title"),
    description: t("rockets"),
  });
}

export default async function RocketsPage() {
  const t = await getTranslations("rockets");

  const rows = db
    .select({
      config: rocketConfigs,
      launchCount: count(launches.id),
    })
    .from(rocketConfigs)
    .innerJoin(launches, eq(launches.rocketConfigId, rocketConfigs.id))
    .groupBy(rocketConfigs.id)
    .orderBy(desc(count(launches.id)))
    .limit(100)
    .all();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-white">{t("title")}</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ config, launchCount }) => (
          <Link
            key={config.id}
            href={`/rocket/${config.id}`}
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-sky-700"
          >
            {config.imageUrl ? (
              <img
                src={config.imageUrl}
                alt=""
                className="mb-3 h-40 w-full rounded-lg object-cover"
                loading="lazy"
              />
            ) : (
              <div className="mb-3 flex h-40 w-full items-center justify-center rounded-lg bg-slate-800 text-4xl">
                🚀
              </div>
            )}
            <div className="font-semibold text-white">{config.fullName ?? config.name}</div>
            <div className="mt-1 text-sm text-slate-400">
              {config.manufacturerName ?? config.family ?? ""}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {t("launches")}: {launchCount}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
