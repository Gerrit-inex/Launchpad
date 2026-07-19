import { and, asc, count, desc, eq, gt, gte, like, lt, lte, type SQL } from "drizzle-orm";
import { fromZonedTime } from "date-fns-tz";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { launches, rocketConfigs } from "@/db/schema";
import { getUserTimeZone } from "@/lib/tz";
import { Link } from "@/i18n/navigation";
import LaunchCard from "@/components/LaunchCard";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const tL = await getTranslations({ locale, namespace: "launches" });
  return pageMeta({
    locale,
    path: "/launches",
    title: tL("title"),
    description: t("launches"),
  });
}

interface Params {
  when?: string;
  provider?: string;
  rocket?: string;
  q?: string;
  page?: string;
  day?: string;
}

export default async function LaunchesPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("launches");

  const when = params.when === "past" ? "past" : "upcoming";
  const page = Math.max(1, Number(params.page) || 1);
  const now = new Date().toISOString();

  // Tages-Filter (aus dem Kalender): Kalendertag in der Nutzer-Zeitzone
  const day = params.day?.match(/^\d{4}-\d{2}-\d{2}$/) ? params.day : undefined;
  let dayRange: { start: string; end: string } | undefined;
  if (day) {
    const [y, m, d] = day.split("-").map(Number);
    const nextDay = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
    dayRange = {
      start: fromZonedTime(`${day}T00:00:00`, tz).toISOString(),
      end: fromZonedTime(`${nextDay}T00:00:00`, tz).toISOString(),
    };
  }

  const conds: SQL[] = dayRange
    ? [gte(launches.net, dayRange.start), lt(launches.net, dayRange.end)]
    : [when === "past" ? lte(launches.net, now) : gt(launches.net, now)];
  if (params.provider) conds.push(eq(launches.providerId, Number(params.provider)));
  if (params.rocket) conds.push(eq(launches.rocketConfigId, Number(params.rocket)));
  if (params.q) conds.push(like(launches.name, `%${params.q}%`));
  const where = and(...conds);

  const total = db.select({ c: count() }).from(launches).where(where).get()?.c ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows = db
    .select()
    .from(launches)
    .where(where)
    .orderBy(
      when === "past" && !dayRange ? desc(launches.net) : asc(launches.net),
      asc(launches.name), // stabile Reihenfolge bei Platzhalter-Terminen
    )
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE)
    .all();

  // Filteroptionen aus den vorhandenen Daten
  const providers = db
    .select({ id: launches.providerId, name: launches.providerName, c: count() })
    .from(launches)
    .groupBy(launches.providerId, launches.providerName)
    .orderBy(desc(count()))
    .limit(40)
    .all()
    .filter((p) => p.id && p.name);
  const rocketOptions = db
    .select({
      id: rocketConfigs.id,
      name: rocketConfigs.fullName,
      fallback: rocketConfigs.name,
      c: count(launches.id),
    })
    .from(rocketConfigs)
    .innerJoin(launches, eq(launches.rocketConfigId, rocketConfigs.id))
    .groupBy(rocketConfigs.id)
    .orderBy(desc(count(launches.id)))
    .limit(40)
    .all();

  const query = (overrides: Record<string, string | undefined>) => {
    const q: Record<string, string> = {};
    for (const [k, v] of Object.entries({ ...params, ...overrides })) {
      if (v) q[k] = String(v);
    }
    delete q.page;
    if (overrides.page) q.page = overrides.page;
    return q;
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-white">{t("title")}</h1>

      {day && (
        <p className="mb-4 rounded-lg border border-sky-900 bg-sky-950/40 px-3 py-2 text-sm text-sky-300">
          {t("dayFilter", { day })} ·{" "}
          <Link href="/launches" className="underline">
            {t("reset")}
          </Link>
        </p>
      )}

      <div className="mb-4 flex gap-2">
        {(["upcoming", "past"] as const).map((w) => (
          <Link
            key={w}
            href={{
              pathname: "/launches",
              query: query({ when: w, page: undefined, day: undefined }),
            }}
            className={
              w === when
                ? "rounded-md bg-sky-600 px-4 py-1.5 text-sm font-semibold text-white"
                : "rounded-md border border-slate-700 px-4 py-1.5 text-sm text-slate-300 hover:border-slate-500"
            }
          >
            {t(w)}
          </Link>
        ))}
      </div>

      <form method="get" className="mb-6 flex flex-wrap items-end gap-3 text-sm">
        <input type="hidden" name="when" value={when} />
        <label className="flex flex-col gap-1">
          <span className="text-xs text-slate-400">{t("provider")}</span>
          <select
            name="provider"
            defaultValue={params.provider ?? ""}
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-200"
          >
            <option value="">{t("all")}</option>
            {providers.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.name} ({p.c})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-slate-400">{t("rocket")}</span>
          <select
            name="rocket"
            defaultValue={params.rocket ?? ""}
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-200"
          >
            <option value="">{t("all")}</option>
            {rocketOptions.map((r) => (
              <option key={r.id} value={String(r.id)}>
                {r.name ?? r.fallback} ({r.c})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-slate-400">{t("search")}</span>
          <input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder={t("search")}
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-200"
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-sky-600 px-4 py-1.5 font-semibold text-white hover:bg-sky-500"
        >
          {t("apply")}
        </button>
        <Link href="/launches" className="px-2 py-1.5 text-slate-400 hover:text-slate-200">
          {t("reset")}
        </Link>
      </form>

      {rows.length === 0 ? (
        <p className="text-slate-400">{t("empty")}</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map((l) => (
            <LaunchCard key={l.id} launch={l} tz={tz} locale={locale} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4 text-sm">
          {page > 1 && (
            <Link
              href={{ pathname: "/launches", query: query({ page: String(page - 1) }) }}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-slate-500"
            >
              {t("prevPage")}
            </Link>
          )}
          <span className="text-slate-400">{t("pageOf", { page, total: totalPages })}</span>
          {page < totalPages && (
            <Link
              href={{ pathname: "/launches", query: query({ page: String(page + 1) }) }}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-slate-500"
            >
              {t("nextPage")}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
