/* eslint-disable @next/next/no-img-element */
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { launches } from "@/db/schema";
import { fmtMonthYear, fmtWeekdayDateTime, isVaguePrecision } from "@/lib/time";
import StatusBadge from "./StatusBadge";

type Launch = typeof launches.$inferSelect;

export function splitLaunchName(name: string): { rocket: string; mission: string | null } {
  const idx = name.indexOf(" | ");
  if (idx === -1) return { rocket: name, mission: null };
  return { rocket: name.slice(0, idx), mission: name.slice(idx + 3) };
}

export default function LaunchCard({
  launch,
  tz,
  locale,
}: {
  launch: Launch;
  tz: string;
  locale: string;
}) {
  const t = useTranslations("launches");
  const { rocket, mission } = splitLaunchName(launch.name);
  const vague = isVaguePrecision(launch.netPrecision);
  return (
    <Link
      href={`/launch/${launch.slug ?? launch.id}`}
      className="flex gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-sky-700 hover:bg-slate-900"
    >
      {launch.imageUrl ? (
        <img
          src={launch.imageUrl}
          alt=""
          className="hidden h-20 w-20 shrink-0 rounded-lg object-cover sm:block"
          loading="lazy"
        />
      ) : (
        <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-2xl sm:flex">
          🚀
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-semibold text-white">{rocket}</span>
          <StatusBadge abbrev={launch.statusAbbrev} name={launch.statusName} />
          {launch.webcastLive ? (
            <span className="animate-pulse rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
              ● LIVE
            </span>
          ) : null}
        </div>
        <div className="mt-0.5 truncate text-sm text-slate-400">
          {mission ?? ""}
          {mission && launch.providerName ? " · " : ""}
          {launch.providerName ?? ""}
        </div>
        <div className="mt-1 text-sm text-sky-300">
          {launch.net
            ? vague
              ? `${fmtMonthYear(launch.net, tz, locale)} · ${t("dateTbd")}`
              : fmtWeekdayDateTime(launch.net, tz, locale)
            : "—"}
        </div>
      </div>
    </Link>
  );
}
