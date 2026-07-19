/* eslint-disable @next/next/no-img-element */
import { count, desc, eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { agencies, launches, rocketConfigs } from "@/db/schema";
import { getUserTimeZone } from "@/lib/tz";
import { fmtDate } from "@/lib/time";
import { pageMeta } from "@/lib/seo";
import {
  computedStats,
  fleetFor,
  formatTurnaround,
  launchesFor,
  notableEvents,
  yearBuckets,
  type NotableEvent,
} from "@/lib/analysis";
import { findRocketTech } from "@/data/rocket-tech";
import {
  checkAgencyQuality,
  checkRocketQuality,
  familyStats,
  type QualityNote,
} from "@/lib/data-quality";
import { Link } from "@/i18n/navigation";
import YearChart from "@/components/YearChart";
import { splitLaunchName } from "@/components/LaunchCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "analysis" });
  return pageMeta({
    locale,
    path: "/analysis",
    title: t("title"),
    description: t("subtitle"),
  });
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-bold text-white">{value}</div>
    </div>
  );
}

async function QualityBox({ notes }: { notes: QualityNote[] }) {
  const t = await getTranslations("analysis.quality");
  if (notes.length === 0) return null;
  return (
    <section className="rounded-xl border border-amber-800/60 bg-amber-950/30 p-4">
      <h2 className="text-sm font-semibold text-amber-300">{t("title")}</h2>
      <p className="mt-0.5 text-xs text-amber-200/60">{t("subtitle")}</p>
      <ul className="mt-2 space-y-1.5">
        {notes.map((n, i) => (
          <li key={i} className="flex gap-2 text-sm text-amber-100/90">
            <span>{n.level === "warn" ? "⚠️" : "ℹ️"}</span>
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <span>{t(n.key as any, n.params as any)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <h2 className="mb-4 text-lg font-semibold text-white">{title}</h2>
      {children}
    </section>
  );
}

async function EventList({ events, tz, locale }: { events: NotableEvent[]; tz: string; locale: string }) {
  const t = await getTranslations("analysis");
  const kindLabel: Record<NotableEvent["kind"], string> = {
    maiden: t("eventMaiden"),
    failure: t("eventFailure"),
    crewed: t("eventCrewed"),
    next: t("eventNext"),
  };
  return (
    <ol className="space-y-2 border-l border-slate-700 pl-4">
      {events.map((e) => {
        const { mission } = splitLaunchName(e.launch.name);
        return (
          <li key={`${e.kind}-${e.launch.id}`} className="relative">
            <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-sky-500" />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="text-xs text-slate-500">
                {e.launch.net ? fmtDate(e.launch.net, tz, locale) : "—"}
              </span>
              <span className="text-sm font-semibold text-white">{kindLabel[e.kind]}</span>
              <span className="text-sm text-slate-300">{mission ?? e.launch.name}</span>
              <span className="flex gap-2 text-xs">
                <Link
                  href={`/launch/${e.launch.slug ?? e.launch.id}`}
                  className="text-sky-400 hover:underline"
                >
                  {t("toLaunch")} →
                </Link>
                {e.videoUrl && (
                  <a
                    href={e.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-red-400 hover:underline"
                  >
                    ▶ {t("video")}
                  </a>
                )}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default async function AnalysisPage({
  searchParams,
}: {
  searchParams: Promise<{ rocket?: string; agency?: string }>;
}) {
  const params = await searchParams;
  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("analysis");

  // Auswahl-Listen (nur Einträge mit Starts in unserer DB)
  const rocketOptions = db
    .select({ id: rocketConfigs.id, name: rocketConfigs.fullName, fallback: rocketConfigs.name, c: count(launches.id) })
    .from(rocketConfigs)
    .innerJoin(launches, eq(launches.rocketConfigId, rocketConfigs.id))
    .groupBy(rocketConfigs.id)
    .orderBy(desc(count(launches.id)))
    .all();
  const agencyOptions = db
    .select({ id: agencies.id, name: agencies.name, c: count(launches.id) })
    .from(agencies)
    .innerJoin(launches, eq(launches.providerId, agencies.id))
    .groupBy(agencies.id)
    .orderBy(desc(count(launches.id)))
    .all();

  const rocketId = params.rocket ? Number(params.rocket) : undefined;
  const agencyId = !rocketId && params.agency ? Number(params.agency) : undefined;

  const config = rocketId
    ? db.select().from(rocketConfigs).where(eq(rocketConfigs.id, rocketId)).get()
    : undefined;
  const agency = agencyId
    ? db.select().from(agencies).where(eq(agencies.id, agencyId)).get()
    : undefined;

  const nf = new Intl.NumberFormat(locale);
  const pct = (ok: number, total: number) =>
    total > 0 ? `${((ok / total) * 100).toFixed(1)} %` : null;

  let content: React.ReactNode = null;

  if (config) {
    const rows = launchesFor({ rocketConfigId: config.id });
    const own = computedStats(rows);
    const total = config.launchCount ?? own.total;
    const success = config.successfulLaunches ?? own.success;
    const failed = config.failedLaunches ?? own.failure;
    const tech = findRocketTech(config.name, config.fullName, config.family);
    const family = familyStats(config);
    const qualityNotes = checkRocketQuality(config, own.total, family);
    const stageLabel: Record<string, string> = {
      "1": t("stage1"), "2": t("stage2"), "3": t("stage3"),
      boosters: t("boosters"), kick: t("kick"),
    };

    content = (
      <div className="space-y-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold text-white">{config.fullName ?? config.name}</h1>
              {config.active != null && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    config.active
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                      : "border-slate-500/40 bg-slate-500/15 text-slate-400"
                  }`}
                >
                  {config.active ? t("active") : t("retired")}
                </span>
              )}
            </div>
            <p className="mt-1 text-slate-400">{config.manufacturerName ?? config.family ?? ""}</p>
            {config.description && (
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
                {config.description}
              </p>
            )}
          </div>
          {config.imageUrl && (
            <img src={config.imageUrl} alt="" className="h-52 w-full rounded-xl object-cover md:w-72" />
          )}
        </div>

        <Section title={t("stats")}>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <Stat label={t("launchesTotal")} value={total != null ? nf.format(total) : null} />
            <Stat label={t("successes")} value={success != null ? nf.format(success) : null} />
            <Stat label={t("failures")} value={failed != null ? nf.format(failed) : null} />
            <Stat
              label={t("successRate")}
              value={total && success != null ? pct(success, total) : null}
            />
            <Stat
              label={t("streak")}
              value={config.consecutiveSuccessfulLaunches ?? null}
            />
            {config.attemptedLandings ? (
              <Stat
                label={t("landings")}
                value={t("landingsValue", {
                  ok: nf.format(config.successfulLandings ?? 0),
                  attempted: nf.format(config.attemptedLandings),
                })}
              />
            ) : null}
            <Stat
              label={t("maiden")}
              value={config.maidenFlight ? fmtDate(config.maidenFlight, "UTC", locale) : null}
            />
            <Stat
              label={t("launchCost")}
              value={
                config.launchCost
                  ? `$${nf.format(Math.round(config.launchCost / 1_000_000))} Mio.`
                  : null
              }
            />
            <Stat
              label={t("reusable")}
              value={config.reusable == null ? null : config.reusable ? t("yes") : t("no")}
            />
            <div title={t("turnaroundHint")}>
              <Stat label={`${t("turnaround")} ⓘ`} value={formatTurnaround(config.fastestTurnaround)} />
            </div>
            <Stat label={t("pending")} value={config.pendingLaunches ?? null} />
          </div>
          {family && (
            <div className="mt-3 rounded-lg border border-sky-900 bg-sky-950/40 p-3">
              <div className="text-xs uppercase tracking-wide text-sky-400">
                {t("familyTotal", { family: family.family })}
              </div>
              <div className="mt-1 font-semibold text-white">
                {t("familyValue", {
                  total: nf.format(family.total),
                  success: nf.format(family.success),
                  failed: nf.format(family.failed),
                  variants: family.variants,
                })}
              </div>
            </div>
          )}
        </Section>

        <QualityBox notes={qualityNotes} />

        <Section title={t("tech")}>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <Stat label={t("length")} value={config.length ? `${config.length} m` : null} />
            <Stat label={t("diameter")} value={config.diameter ? `${config.diameter} m` : null} />
            <Stat label={t("launchMass")} value={config.launchMass ? `${nf.format(config.launchMass)} t` : null} />
            <Stat label={t("thrust")} value={config.toThrust ? `${nf.format(config.toThrust)} kN` : null} />
            <Stat
              label={t("stages")}
              value={
                config.minStage && config.maxStage
                  ? config.minStage === config.maxStage
                    ? config.maxStage
                    : `${config.minStage}–${config.maxStage}`
                  : (config.maxStage ?? null)
              }
            />
            <Stat label={t("leo")} value={config.leoCapacity ? `${nf.format(config.leoCapacity)} kg` : null} />
            <Stat label={t("gto")} value={config.gtoCapacity ? `${nf.format(config.gtoCapacity)} kg` : null} />
            <Stat label={t("geo")} value={config.geoCapacity ? `${nf.format(config.geoCapacity)} kg` : null} />
            <Stat label={t("sso")} value={config.ssoCapacity ? `${nf.format(config.ssoCapacity)} kg` : null} />
          </div>
          {tech && (
            <div className="mt-5">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                {t("engines")}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full max-w-2xl text-left text-sm">
                  <tbody>
                    {tech.engines.map((e) => (
                      <tr key={e.stage + e.engine} className="border-t border-slate-800">
                        <td className="py-2 pr-4 font-semibold text-slate-300">
                          {stageLabel[e.stage]}
                        </td>
                        <td className="py-2 pr-4 text-white">{e.engine}</td>
                        <td className="py-2 text-slate-400">{e.propellant}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {t("techSourceNote")}{" "}
                {tech.sources.map((s, i) => (
                  <span key={s.url}>
                    {i > 0 && " · "}
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-400 hover:underline"
                    >
                      {s.title}
                    </a>
                  </span>
                ))}
              </p>
            </div>
          )}
        </Section>

        {rows.length > 0 && (
          <Section title={t("perYear")}>
            <p className="mb-2 text-xs text-slate-500">{t("inDb", { count: rows.length })}</p>
            <YearChart
              data={yearBuckets(rows)}
              labels={{ success: t("chartSuccess"), failure: t("chartFailure"), other: t("chartOther") }}
            />
          </Section>
        )}

        {rows.length > 0 && (
          <Section title={t("events")}>
            <EventList events={notableEvents(rows)} tz={tz} locale={locale} />
          </Section>
        )}

        <Section title={t("sources")}>
          <ul className="space-y-1 text-sm">
            <li className="text-slate-400">{t("sourceLl2")}</li>
            {config.wikiUrl && (
              <li>
                <a href={config.wikiUrl} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">
                  Wikipedia
                </a>
              </li>
            )}
            {config.infoUrl && (
              <li>
                <a href={config.infoUrl} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">
                  {config.infoUrl}
                </a>
              </li>
            )}
          </ul>
        </Section>
      </div>
    );
  } else if (agency) {
    const rows = launchesFor({ providerId: agency.id });
    const own = computedStats(rows);
    const total = agency.totalLaunchCount ?? own.total;
    const success = agency.successfulLaunches ?? own.success;
    const failed = agency.failedLaunches ?? own.failure;
    const fleet = fleetFor(agency.id);
    const qualityNotes = checkAgencyQuality(agency, own.total);

    content = (
      <div className="space-y-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-white">{agency.name}</h1>
            <p className="mt-1 text-slate-400">
              {[agency.type, agency.countryCode].filter(Boolean).join(" · ")}
            </p>
            {agency.description && (
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
                {agency.description}
              </p>
            )}
          </div>
          {(agency.logoUrl ?? agency.imageUrl) && (
            <img
              src={agency.logoUrl ?? agency.imageUrl ?? ""}
              alt=""
              className="h-32 w-full rounded-xl bg-slate-900 object-contain p-3 md:w-64"
            />
          )}
        </div>

        <Section title={t("stats")}>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <Stat label={t("launchesTotal")} value={total != null ? nf.format(total) : null} />
            <Stat label={t("successes")} value={success != null ? nf.format(success) : null} />
            <Stat label={t("failures")} value={failed != null ? nf.format(failed) : null} />
            <Stat label={t("successRate")} value={total && success != null ? pct(success, total) : null} />
            <Stat label={t("streak")} value={agency.consecutiveSuccessfulLaunches ?? null} />
            <Stat label={t("pending")} value={agency.pendingLaunches ?? null} />
            <Stat label={t("founded")} value={agency.foundingYear ?? null} />
            <Stat label={t("administrator")} value={agency.administrator ?? null} />
            <Stat label={t("spacecraft")} value={agency.spacecraftText ?? null} />
          </div>
        </Section>

        <QualityBox notes={qualityNotes} />

        {fleet.length > 0 && (
          <Section title={t("fleet")}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {fleet.map(({ config: c, launchCount }) => (
                <Link
                  key={c.id}
                  href={{ pathname: "/analysis", query: { rocket: String(c.id) } }}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-3 hover:border-sky-700"
                >
                  <span className="font-semibold text-white">{c.fullName ?? c.name}</span>
                  <span className="text-sm text-slate-400">{launchCount}×</span>
                </Link>
              ))}
            </div>
          </Section>
        )}

        {rows.length > 0 && (
          <Section title={t("perYear")}>
            <p className="mb-2 text-xs text-slate-500">{t("inDb", { count: rows.length })}</p>
            <YearChart
              data={yearBuckets(rows)}
              labels={{ success: t("chartSuccess"), failure: t("chartFailure"), other: t("chartOther") }}
            />
          </Section>
        )}

        {rows.length > 0 && (
          <Section title={t("events")}>
            <EventList events={notableEvents(rows)} tz={tz} locale={locale} />
          </Section>
        )}

        <Section title={t("sources")}>
          <ul className="space-y-1 text-sm">
            <li className="text-slate-400">{t("sourceLl2")}</li>
            {agency.wikiUrl && (
              <li>
                <a href={agency.wikiUrl} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">
                  Wikipedia
                </a>
              </li>
            )}
            {agency.infoUrl && (
              <li>
                <a href={agency.infoUrl} target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">
                  {agency.infoUrl}
                </a>
              </li>
            )}
          </ul>
        </Section>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-white">📊 {t("title")}</h1>
      <p className="mb-6 text-sm text-slate-400">{t("subtitle")}</p>

      <div className="mb-8 flex flex-wrap items-end gap-3">
        <form method="get" className="flex items-end gap-2 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-slate-400">{t("rocket")}</span>
            <select
              name="rocket"
              defaultValue={rocketId ? String(rocketId) : ""}
              className="max-w-64 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-200"
            >
              <option value="">—</option>
              {rocketOptions.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.name ?? r.fallback} ({r.c})
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="rounded-md bg-sky-600 px-4 py-1.5 font-semibold text-white hover:bg-sky-500">
            {t("show")}
          </button>
        </form>
        <form method="get" className="flex items-end gap-2 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-slate-400">{t("agency")}</span>
            <select
              name="agency"
              defaultValue={agencyId ? String(agencyId) : ""}
              className="max-w-64 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-200"
            >
              <option value="">—</option>
              {agencyOptions.map((a) => (
                <option key={a.id} value={String(a.id)}>
                  {a.name} ({a.c})
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="rounded-md bg-sky-600 px-4 py-1.5 font-semibold text-white hover:bg-sky-500">
            {t("show")}
          </button>
        </form>
      </div>

      {content ?? (
        <div>
          <p className="mb-4 text-slate-400">{t("pickPrompt")}</p>
          <div className="flex flex-wrap gap-2">
            {rocketOptions.slice(0, 6).map((r) => (
              <Link
                key={`r${r.id}`}
                href={{ pathname: "/analysis", query: { rocket: String(r.id) } }}
                className="rounded-full border border-slate-700 px-4 py-1.5 text-sm text-slate-200 hover:border-sky-600"
              >
                🚀 {r.name ?? r.fallback}
              </Link>
            ))}
            {agencyOptions.slice(0, 6).map((a) => (
              <Link
                key={`a${a.id}`}
                href={{ pathname: "/analysis", query: { agency: String(a.id) } }}
                className="rounded-full border border-slate-700 px-4 py-1.5 text-sm text-slate-200 hover:border-sky-600"
              >
                🏢 {a.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
