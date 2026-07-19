import { count, desc, eq, gt } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { agencies, launches, rocketConfigs } from "@/db/schema";
import { getUserTimeZone } from "@/lib/tz";
import { mailEnabled } from "@/lib/brevo";
import { pageMeta } from "@/lib/seo";
import IcsBuilder from "@/components/IcsBuilder";
import { subscribeAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "alerts" });
  return pageMeta({ locale, path: "/alerts", title: t("title"), description: t("subtitle") });
}

const STATUS_STYLE: Record<string, string> = {
  sent: "border-sky-800 bg-sky-950/40 text-sky-300",
  updated: "border-emerald-800 bg-emerald-950/40 text-emerald-300",
  confirmed: "border-emerald-800 bg-emerald-950/40 text-emerald-300",
  unsubscribed: "border-slate-700 bg-slate-900 text-slate-300",
  invalid: "border-amber-800 bg-amber-950/40 text-amber-300",
  error: "border-red-800 bg-red-950/40 text-red-300",
  unavailable: "border-amber-800 bg-amber-950/40 text-amber-300",
  badtoken: "border-red-800 bg-red-950/40 text-red-300",
};

export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ sub?: string }>;
}) {
  const { sub } = await searchParams;
  const locale = await getLocale();
  const tz = await getUserTimeZone();
  const t = await getTranslations("alerts");

  // Nur Anbieter/Raketen mit KOMMENDEN Starts anbieten — für ein Abo
  // sind historische Akteure (Sowjetprogramm & Co.) irrelevant
  const now = new Date().toISOString();
  const providerOptions = db
    .select({ id: agencies.id, name: agencies.name, c: count(launches.id) })
    .from(agencies)
    .innerJoin(launches, eq(launches.providerId, agencies.id))
    .where(gt(launches.net, now))
    .groupBy(agencies.id)
    .orderBy(desc(count(launches.id)))
    .limit(15)
    .all();
  const rocketOptions = db
    .select({ id: rocketConfigs.id, name: rocketConfigs.name, c: count(launches.id) })
    .from(rocketConfigs)
    .innerJoin(launches, eq(launches.rocketConfigId, rocketConfigs.id))
    .where(gt(launches.net, now))
    .groupBy(rocketConfigs.id)
    .orderBy(desc(count(launches.id)))
    .limit(15)
    .all();

  const statusKey = sub && STATUS_STYLE[sub] ? sub : null;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-bold text-white">🔔 {t("title")}</h1>
      <p className="mb-6 text-sm text-slate-400">{t("subtitle")}</p>

      {statusKey && (
        <p className={`mb-6 rounded-lg border px-4 py-3 text-sm ${STATUS_STYLE[statusKey]}`}>
          {t(`status.${statusKey}` as "status.sent")}
        </p>
      )}

      <section className="mb-8 rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <h2 className="mb-1 text-lg font-semibold text-white">📅 {t("ics.title")}</h2>
        <p className="mb-4 text-sm text-slate-400">{t("ics.desc")}</p>
        <IcsBuilder
          providers={providerOptions.map((p) => ({ id: p.id, name: p.name }))}
          rockets={rocketOptions.map((r) => ({ id: r.id, name: r.name }))}
          locale={locale}
          labels={{
            providers: t("ics.providers"),
            rockets: t("ics.rockets"),
            crewedOnly: t("crewedOnly"),
            urlLabel: t("ics.urlLabel"),
            copy: t("ics.copy"),
            copied: t("ics.copied"),
            openWebcal: t("ics.openWebcal"),
            hint: t("ics.hint"),
          }}
        />
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <h2 className="mb-1 text-lg font-semibold text-white">✉️ {t("mail.title")}</h2>
        <p className="mb-4 text-sm text-slate-400">{t("mail.desc")}</p>
        {!mailEnabled() ? (
          <p className="rounded-lg border border-amber-800 bg-amber-950/40 px-4 py-3 text-sm text-amber-300">
            {t("status.unavailable")}
          </p>
        ) : (
          <form action={subscribeAction} className="space-y-4">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="timezone" value={tz} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t("mail.email")}
              </label>
              <input
                type="email"
                name="email"
                required
                placeholder="du@beispiel.de"
                className="w-full max-w-sm rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200"
              />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t("mail.providers")}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {providerOptions.slice(0, 8).map((p) => (
                  <label key={p.id} className="flex items-center gap-1.5 text-sm text-slate-200">
                    <input type="checkbox" name="providers" value={p.id} />
                    {p.name}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-500">{t("mail.providersHint")}</p>
            </div>
            <div className="space-y-1.5">
              {(
                [
                  ["remind24h", true],
                  ["remind1h", true],
                  ["delayAlerts", true],
                  ["crewedOnly", false],
                ] as const
              ).map(([key, def]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-slate-200">
                  <input type="checkbox" name={key} defaultChecked={def} />
                  {t(`mail.${key}` as "mail.remind24h")}
                </label>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-lg bg-sky-600 px-5 py-2 font-semibold text-white hover:bg-sky-500"
            >
              {t("mail.submit")}
            </button>
            <p className="text-xs text-slate-500">{t("mail.privacy")}</p>
          </form>
        )}
      </section>
    </div>
  );
}
