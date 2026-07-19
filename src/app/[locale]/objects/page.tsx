import { asc } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { spaceObjects } from "@/db/schema";
import { Link } from "@/i18n/navigation";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const TYPE_EMOJI: Record<string, string> = {
  telescope: "🔭",
  station: "🛰️",
  probe: "🛸",
  satellite: "📡",
  constellation: "✨",
};
const TYPE_ORDER = ["telescope", "station", "probe", "satellite", "constellation"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "objects" });
  return pageMeta({
    locale,
    path: "/objects",
    title: t("title"),
    description: t("metaList"),
  });
}

export default async function ObjectsPage() {
  const locale = await getLocale();
  const t = await getTranslations("objects");
  const rows = db.select().from(spaceObjects).orderBy(asc(spaceObjects.name)).all();

  const byType = new Map<string, typeof rows>();
  for (const o of rows) {
    if (!byType.has(o.type)) byType.set(o.type, []);
    byType.get(o.type)!.push(o);
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-white">{t("title")}</h1>
      <p className="mb-8 text-sm text-slate-400">{t("subtitle")}</p>

      {TYPE_ORDER.filter((type) => byType.has(type)).map((type) => (
        <section key={type} className="mb-8">
          <h2 className="mb-3 text-lg font-semibold text-white">
            {TYPE_EMOJI[type]} {t(type as "telescope")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {byType.get(type)!.map((o) => (
              <Link
                key={o.slug}
                href={`/object/${o.slug}`}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-sky-700"
              >
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{TYPE_EMOJI[o.type]}</span>
                  <span className="font-semibold text-white">{o.name}</span>
                  {o.status === "active" && (
                    <span className="ml-auto rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      {t("active")}
                    </span>
                  )}
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-slate-400">
                  {locale === "de" ? o.orbitDe : o.orbitEn}
                </p>
                <p className="mt-1 text-xs text-slate-500">{o.agencyName}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
