import { desc, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { db } from "@/db";
import { syncLog } from "@/db/schema";
import { getMediaSettings } from "@/lib/settings";
import { youtubeEnabled } from "@/lib/youtube";
import { refreshMediaAction, saveSettingsAction } from "./actions";

export const dynamic = "force-dynamic";

// Admin-Bereich soll nicht in Suchmaschinen auftauchen
export const metadata = { robots: { index: false, follow: false } };

const inputCls =
  "w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200";
const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="mb-4 text-lg font-semibold text-white">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export default async function AdminPage() {
  const t = await getTranslations("admin");
  const s = getMediaSettings();

  const lastRuns = db
    .select()
    .from(syncLog)
    .orderBy(desc(syncLog.id))
    .limit(8)
    .all();
  const ytOk = youtubeEnabled();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-bold text-white">⚙️ {t("title")}</h1>
      <p className="mb-6 text-sm text-slate-400">{t("subtitle")}</p>

      {!ytOk && (
        <p className="mb-4 rounded-lg border border-amber-800 bg-amber-950/40 px-3 py-2 text-sm text-amber-300">
          {t("noKey")}
        </p>
      )}

      <form action={saveSettingsAction} className="space-y-6">
        <Section title={t("language")}>
          <div>
            <label className={labelCls}>{t("languageMode")}</label>
            <select name="languageMode" defaultValue={s.languageMode} className={inputCls}>
              <option value="ui-first">{t("langUiFirst")}</option>
              <option value="de-only">{t("langDeOnly")}</option>
              <option value="en-only">{t("langEnOnly")}</option>
            </select>
            <p className="mt-1 text-xs text-slate-500">{t("languageHint")}</p>
          </div>
        </Section>

        <Section title={`1. ${t("recentTitle")}`}>
          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input type="checkbox" name="recentEnabled" defaultChecked={s.recent.enabled} />
            {t("enabled")}
          </label>
          <div>
            <label className={labelCls}>{t("weeksBefore")}</label>
            <input
              type="number"
              name="weeksBefore"
              min={1}
              max={52}
              defaultValue={s.recent.weeksBefore}
              className={inputCls}
            />
            <p className="mt-1 text-xs text-slate-500">{t("weeksBeforeHint")}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t("querySuffixDe")}</label>
              <input name="querySuffixDe" defaultValue={s.recent.querySuffixDe} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t("querySuffixEn")}</label>
              <input name="querySuffixEn" defaultValue={s.recent.querySuffixEn} className={inputCls} />
            </div>
          </div>
        </Section>

        <Section title={`2. ${t("explainerTitle")}`}>
          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input type="checkbox" name="explainerEnabled" defaultChecked={s.explainer.enabled} />
            {t("enabled")}
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t("explainerQueryDe")}</label>
              <input name="explainerQueryDe" defaultValue={s.explainer.queryDe} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t("explainerQueryEn")}</label>
              <input name="explainerQueryEn" defaultValue={s.explainer.queryEn} className={inputCls} />
            </div>
          </div>
          <p className="text-xs text-slate-500">{t("placeholderHint")}</p>
          <div>
            <label className={labelCls}>{t("cacheDays")}</label>
            <input
              type="number"
              name="cacheDays"
              min={1}
              max={90}
              defaultValue={s.explainer.cacheDays}
              className={inputCls}
            />
          </div>
        </Section>

        <Section title={`3. ${t("newsTitle")}`}>
          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input type="checkbox" name="newsEnabled" defaultChecked={s.news.enabled} />
            {t("enabled")}
          </label>
          <div>
            <label className={labelCls}>{t("feeds")}</label>
            <textarea
              name="feeds"
              rows={4}
              defaultValue={s.news.feeds.join("\n")}
              placeholder="https://www.raumfahrer.net/feed/"
              className={inputCls}
            />
            <p className="mt-1 text-xs text-slate-500">{t("feedsHint")}</p>
          </div>
          <div>
            <label className={labelCls}>{t("maxItems")}</label>
            <input
              type="number"
              name="maxItems"
              min={3}
              max={50}
              defaultValue={s.news.maxItems}
              className={inputCls}
            />
          </div>
        </Section>

        <button
          type="submit"
          className="rounded-lg bg-sky-600 px-5 py-2 font-semibold text-white hover:bg-sky-500"
        >
          {t("save")}
        </button>
      </form>

      <form action={refreshMediaAction} className="mt-3">
        <button
          type="submit"
          className="rounded-lg border border-slate-600 px-5 py-2 text-sm text-slate-200 hover:border-slate-400"
        >
          🔄 {t("refreshNow")}
        </button>
        <p className="mt-1 text-xs text-slate-500">{t("refreshHint")}</p>
      </form>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-white">{t("lastRuns")}</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-3 py-2">{t("source")}</th>
                <th className="px-3 py-2">{t("time")}</th>
                <th className="px-3 py-2">{t("status")}</th>
                <th className="px-3 py-2">{t("details")}</th>
              </tr>
            </thead>
            <tbody>
              {lastRuns.map((r) => (
                <tr key={r.id} className="border-t border-slate-800/60">
                  <td className="px-3 py-2 font-mono text-xs text-slate-300">{r.source}</td>
                  <td className="px-3 py-2 text-xs text-slate-400">
                    {r.finishedAt?.replace("T", " ").slice(0, 19)}
                  </td>
                  <td className="px-3 py-2">{r.ok ? "✅" : "❌"}</td>
                  <td className="max-w-72 truncate px-3 py-2 text-xs text-slate-400">
                    {r.items != null ? `${r.items} Items` : ""}
                    {r.message ? ` · ${r.message}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
