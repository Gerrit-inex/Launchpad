// Konfigurierbare Medien-Zusammenstellung (Admin-Seite /admin).
// Gespeichert als JSON im KV-Store (sync_state), Key "media_settings".

import { getState, setState } from "@/sync/state";

export type LanguageMode = "ui-first" | "de-only" | "en-only";

export interface MediaSettings {
  // Sprachpriorität für Videos & News
  languageMode: LanguageMode;
  // Zeile 1: aktuelle Videos zum Start
  recent: {
    enabled: boolean;
    weeksBefore: number; // Veröffentlichung max. N Wochen vor dem Start
    querySuffixDe: string;
    querySuffixEn: string;
  };
  // Zeile 2: Erklärvideos zur Rakete
  explainer: {
    enabled: boolean;
    queryDe: string; // {rakete} wird durch den Raketennamen ersetzt
    queryEn: string; // {rocket} wird durch den Raketennamen ersetzt
    cacheDays: number; // Erklärvideos ändern sich selten
  };
  // Zeile 3: News (deutsche RSS-Feeds zuerst, dann englische SNAPI-Artikel)
  news: {
    enabled: boolean;
    feeds: string[]; // RSS-URLs (deutschsprachige Quellen)
    maxItems: number;
  };
}

export const DEFAULT_MEDIA_SETTINGS: MediaSettings = {
  languageMode: "ui-first",
  recent: {
    enabled: true,
    weeksBefore: 3,
    querySuffixDe: "Raketenstart",
    querySuffixEn: "launch",
  },
  explainer: {
    enabled: true,
    queryDe: "{rakete} Rakete erklärt Doku",
    queryEn: "{rocket} rocket explained",
    cacheDays: 7,
  },
  news: {
    enabled: true,
    feeds: ["https://www.raumfahrer.net/feed/"],
    maxItems: 12,
  },
};

const KEY = "media_settings";

export function getMediaSettings(): MediaSettings {
  try {
    const raw = getState(KEY);
    if (!raw) return DEFAULT_MEDIA_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MediaSettings>;
    return {
      languageMode: parsed.languageMode ?? DEFAULT_MEDIA_SETTINGS.languageMode,
      recent: { ...DEFAULT_MEDIA_SETTINGS.recent, ...parsed.recent },
      explainer: { ...DEFAULT_MEDIA_SETTINGS.explainer, ...parsed.explainer },
      news: { ...DEFAULT_MEDIA_SETTINGS.news, ...parsed.news },
    };
  } catch {
    return DEFAULT_MEDIA_SETTINGS;
  }
}

export function saveMediaSettings(settings: MediaSettings): void {
  setState(KEY, JSON.stringify(settings));
}

// Sprachreihenfolge für Suche & Anzeige, abhängig von Modus und UI-Sprache
export function languageOrder(settings: MediaSettings, uiLocale: string): ("de" | "en")[] {
  switch (settings.languageMode) {
    case "de-only":
      return ["de"];
    case "en-only":
      return ["en"];
    default:
      return uiLocale === "de" ? ["de", "en"] : ["en", "de"];
  }
}
