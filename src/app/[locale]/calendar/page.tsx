import { and, asc, gte, lte, isNotNull } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { launches } from "@/db/schema";
import { getUserTimeZone } from "@/lib/tz";
import { dayKey, fmtTime } from "@/lib/time";
import { Link } from "@/i18n/navigation";
import { splitLaunchName } from "@/components/LaunchCard";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const tCal = await getTranslations({ locale, namespace: "calendar" });
  return pageMeta({
    locale,
    path: "/calendar",
    title: tCal("title"),
    description: t("calendar"),
  });
}

const DOT: Record<string, string> = {
  Go: "bg-emerald-400",
  Success: "bg-emerald-400",
  TBC: "bg-amber-400",
  TBD: "bg-slate-400",
  Hold: "bg-orange-400",
  Failure: "bg-red-400",
  "Partial Failure": "bg-orange-400",
  "In Flight": "bg-sky-400",
};

function monthParam(raw: string | undefined): { year: number; month: number } {
  const m = raw?.match(/^(\d{4})-(\d{2})$/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    if (year >= 1950 && year <= 2100 && month >= 1 && month <= 12) return { year, month };
  }
  const now = new Date();
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { year, month } = monthParam((await searchParams).month);
  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("calendar");

  // Instanten-Fenster großzügig wählen (±2 Tage) und dann per Zeitzone bucketen
  const windowStart = new Date(Date.UTC(year, month - 1, 1) - 2 * 86_400_000).toISOString();
  const windowEnd = new Date(Date.UTC(year, month, 1) + 2 * 86_400_000).toISOString();
  const rows = db
    .select()
    .from(launches)
    .where(
      and(isNotNull(launches.net), gte(launches.net, windowStart), lte(launches.net, windowEnd)),
    )
    .orderBy(asc(launches.net))
    .all();

  const byDay = new Map<string, typeof rows>();
  for (const l of rows) {
    const key = dayKey(l.net!, tz);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(l);
  }

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // Montag = 0
  const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const todayKey = dayKey(new Date().toISOString(), tz);
  const monthPrefix = `${year}-${pad2(month)}`;
  const launchesThisMonth = [...byDay.entries()].filter(([k]) => k.startsWith(monthPrefix));
  const count = launchesThisMonth.reduce((acc, [, ls]) => acc + ls.length, 0);

  const prev = month === 1 ? `${year - 1}-12` : `${year}-${pad2(month - 1)}`;
  const next = month === 12 ? `${year + 1}-01` : `${year}-${pad2(month + 1)}`;
  const monthName = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));

  // Wochentagsköpfe ab Montag
  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    weekdayFmt.format(new Date(Date.UTC(2024, 0, 1 + i))), // 2024-01-01 war ein Montag
  );

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-white">
          {t("title")} — {monthName}
        </h1>
        <div className="flex items-center gap-2 text-sm">
          <Link
            href={`/calendar?month=${prev}`}
            className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-slate-500"
          >
            {t("prev")}
          </Link>
          <Link
            href="/calendar"
            className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-slate-500"
          >
            {t("today")}
          </Link>
          <Link
            href={`/calendar?month=${next}`}
            className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-slate-500"
          >
            {t("next")}
          </Link>
        </div>
      </div>

      <p className="mb-4 text-sm text-slate-400">
        {count > 0 ? t("launchesInMonth", { count }) : t("empty")}
      </p>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-800 bg-slate-800">
        {weekdays.map((w) => (
          <div
            key={w}
            className="bg-slate-950 px-2 py-2 text-center text-xs font-semibold uppercase text-slate-400"
          >
            {w}
          </div>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <div key={`empty-${i}`} className="min-h-24 bg-slate-950/60" />;
          const key = `${monthPrefix}-${pad2(day)}`;
          const dayLaunches = byDay.get(key) ?? [];
          const isToday = key === todayKey;
          return (
            <div
              key={key}
              className={`min-h-24 bg-slate-950 p-1.5 ${isToday ? "ring-2 ring-inset ring-sky-500" : ""}`}
            >
              <div
                className={`mb-1 text-right text-xs ${isToday ? "font-bold text-sky-400" : "text-slate-500"}`}
              >
                {day}
              </div>
              <div className="space-y-1">
                {dayLaunches.slice(0, 3).map((l) => (
                  <Link
                    key={l.id}
                    href={`/launch/${l.slug ?? l.id}`}
                    title={l.name}
                    className="flex items-center gap-1 rounded bg-slate-900 px-1 py-0.5 text-[11px] leading-tight text-slate-200 hover:bg-slate-800"
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[l.statusAbbrev ?? ""] ?? "bg-slate-400"}`}
                    />
                    <span className="truncate">
                      {fmtTime(l.net!, tz, locale)}{" "}
                      {splitLaunchName(l.name).mission ?? l.name}
                    </span>
                  </Link>
                ))}
                {dayLaunches.length > 3 && (
                  <Link
                    href={{ pathname: "/launches", query: { day: key } }}
                    className="block px-1 text-[10px] text-sky-400 hover:underline"
                  >
                    {t("more", { count: dayLaunches.length - 3 })}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
