"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { youtubeVideos } from "@/db/schema";
import {
  getMediaSettings,
  saveMediaSettings,
  type LanguageMode,
  type MediaSettings,
} from "@/lib/settings";
import { syncFeeds } from "@/sync/feeds";
import { syncYouTube } from "@/sync/youtube";
import { loggedRun } from "@/sync/state";

function clampInt(v: FormDataEntryValue | null, fallback: number, min: number, max: number) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export async function saveSettingsAction(formData: FormData): Promise<void> {
  const current = getMediaSettings();
  const mode = String(formData.get("languageMode"));
  const settings: MediaSettings = {
    languageMode: (["ui-first", "de-only", "en-only"] as LanguageMode[]).includes(
      mode as LanguageMode,
    )
      ? (mode as LanguageMode)
      : current.languageMode,
    recent: {
      enabled: formData.get("recentEnabled") === "on",
      weeksBefore: clampInt(formData.get("weeksBefore"), current.recent.weeksBefore, 1, 52),
      querySuffixDe: String(formData.get("querySuffixDe") ?? "").trim(),
      querySuffixEn: String(formData.get("querySuffixEn") ?? "").trim(),
    },
    explainer: {
      enabled: formData.get("explainerEnabled") === "on",
      queryDe:
        String(formData.get("explainerQueryDe") ?? "").trim() || current.explainer.queryDe,
      queryEn:
        String(formData.get("explainerQueryEn") ?? "").trim() || current.explainer.queryEn,
      cacheDays: clampInt(formData.get("cacheDays"), current.explainer.cacheDays, 1, 90),
    },
    news: {
      enabled: formData.get("newsEnabled") === "on",
      feeds: String(formData.get("feeds") ?? "")
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => /^https?:\/\//.test(s)),
      maxItems: clampInt(formData.get("maxItems"), current.news.maxItems, 3, 50),
    },
  };
  saveMediaSettings(settings);
  revalidatePath("/", "layout");
}

// Video-Cache leeren und mit den aktuellen Einstellungen sofort neu suchen
export async function refreshMediaAction(): Promise<void> {
  db.delete(youtubeVideos).run();
  await loggedRun("feeds", syncFeeds);
  await loggedRun("youtube", syncYouTube);
  revalidatePath("/", "layout");
}
