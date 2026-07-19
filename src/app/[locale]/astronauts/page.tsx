/* eslint-disable @next/next/no-img-element */
import { asc, count, desc, like, type SQL } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { db } from "@/db";
import { astronauts } from "@/db/schema";
import { Link } from "@/i18n/navigation";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const tA = await getTranslations({ locale, namespace: "astronauts" });
  return pageMeta({
    locale,
    path: "/astronauts",
    title: tA("title"),
    description: t("astronauts"),
  });
}

export default async function AstronautsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const t = await getTranslations("astronauts");
  const tL = await getTranslations("launches");
  const page = Math.max(1, Number(params.page) || 1);

  const where: SQL | undefined = params.q
    ? like(astronauts.name, `%${params.q}%`)
    : undefined;

  const total =
    db.select({ c: count() }).from(astronauts).where(where).get()?.c ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows = db
    .select()
    .from(astronauts)
    .where(where)
    .orderBy(desc(astronauts.inSpace), desc(astronauts.flightsCount), asc(astronauts.name))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE)
    .all();

  const query = (overrides: Record<string, string | undefined>) => {
    const q: Record<string, string> = {};
    for (const [k, v] of Object.entries({ ...params, ...overrides })) {
      if (v) q[k] = String(v);
    }
    return q;
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-white">{t("title")}</h1>

      <form method="get" className="mb-6 flex gap-2 text-sm">
        <input
          name="q"
          defaultValue={params.q ?? ""}
          placeholder={t("search")}
          className="w-64 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200"
        />
        <button
          type="submit"
          className="rounded-md bg-sky-600 px-4 py-1.5 font-semibold text-white hover:bg-sky-500"
        >
          {tL("apply")}
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="text-slate-400">{t("empty")}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((a) => (
            <Link
              key={a.id}
              href={`/astronaut/${a.id}`}
              className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3 hover:border-sky-700"
            >
              {a.profileImageUrl ? (
                <img
                  src={a.profileImageUrl}
                  alt=""
                  className="h-14 w-14 rounded-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-xl">
                  👨‍🚀
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate font-semibold text-white">
                  {a.name}
                  {a.inSpace ? " 🛰️" : ""}
                </div>
                <div className="truncate text-xs text-slate-400">
                  {a.agencyName ?? a.nationality ?? ""}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4 text-sm">
          {page > 1 && (
            <Link
              href={{ pathname: "/astronauts", query: query({ page: String(page - 1) }) }}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-slate-500"
            >
              {tL("prevPage")}
            </Link>
          )}
          <span className="text-slate-400">{tL("pageOf", { page, total: totalPages })}</span>
          {page < totalPages && (
            <Link
              href={{ pathname: "/astronauts", query: query({ page: String(page + 1) }) }}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-slate-500"
            >
              {tL("nextPage")}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
