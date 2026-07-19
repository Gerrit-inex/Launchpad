// Datenprüfung für den Analyse-Bereich: hinterfragt die LL2-Statistiken
// kritisch, statt sie blind anzuzeigen. Jede Auffälligkeit wird dem Nutzer
// transparent gemacht (Quelle: Abgleich mit unserer eigenen Launch-Datenbank,
// interne Konsistenzregeln und Frische-Checks).

import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { rocketConfigs } from "@/db/schema";
import { getState } from "@/sync/state";

export interface QualityNote {
  level: "info" | "warn";
  key: string; // i18n-Key unter analysis.quality.*
  params: Record<string, string | number>;
}

export interface FamilyStats {
  family: string;
  variants: number;
  total: number;
  success: number;
  failed: number;
}

type Config = typeof rocketConfigs.$inferSelect;

// Alle Varianten derselben Raketenfamilie aggregieren (z.B. Starship V1+V2+V3)
export function familyStats(config: Config): FamilyStats | null {
  if (!config.family) return null;
  const siblings = db
    .select()
    .from(rocketConfigs)
    .where(and(eq(rocketConfigs.family, config.family), isNotNull(rocketConfigs.launchCount)))
    .all()
    .filter((c) => (c.launchCount ?? 0) > 0);
  if (siblings.length <= 1) return null;
  return {
    family: config.family,
    variants: siblings.length,
    total: siblings.reduce((s, c) => s + (c.launchCount ?? 0), 0),
    success: siblings.reduce((s, c) => s + (c.successfulLaunches ?? 0), 0),
    failed: siblings.reduce((s, c) => s + (c.failedLaunches ?? 0), 0),
  };
}

function commonChecks(notes: QualityNote[]): void {
  // Läuft der Historie-Import noch, sind eigene Zählungen zwangsläufig unvollständig
  if (!getState("history_done")) {
    const offset = getState("history_offset") ?? "0";
    notes.push({
      level: "info",
      key: "historyLoading",
      params: { count: Number(offset) },
    });
  }
  // Veraltete LL2-Statistiken erkennen
  const statsAt = getState("stats_last_refresh");
  if (!statsAt || Date.now() - new Date(statsAt).getTime() > 48 * 60 * 60 * 1000) {
    notes.push({
      level: "warn",
      key: "statsStale",
      params: { hours: statsAt ? Math.round((Date.now() - new Date(statsAt).getTime()) / 3_600_000) : 999 },
    });
  }
}

export function checkRocketQuality(
  config: Config,
  ownPastCount: number,
  family: FamilyStats | null,
): QualityNote[] {
  const notes: QualityNote[] = [];

  // Varianten-Splitting transparent machen (Starship V1/V2/V3 ...)
  if (family) {
    notes.push({
      level: "info",
      key: "variants",
      params: {
        name: config.fullName ?? config.name,
        family: family.family,
        variants: family.variants,
        total: family.total,
      },
    });
  }

  // Interne Konsistenz der LL2-Zahlen
  const total = config.launchCount ?? 0;
  const success = config.successfulLaunches ?? 0;
  const failed = config.failedLaunches ?? 0;
  if (success + failed > total) {
    notes.push({
      level: "warn",
      key: "inconsistent",
      params: { success, failed, total },
    });
  }

  // Abgleich LL2 vs. eigene Datenbank (nur sinnvoll, wenn Historie komplett)
  if (getState("history_done") && total > 0) {
    const diff = Math.abs(total - ownPastCount);
    if (diff > Math.max(2, total * 0.1)) {
      notes.push({
        level: "warn",
        key: "dbMismatch",
        params: { ll2: total, own: ownPastCount },
      });
    }
  }

  commonChecks(notes);
  return notes;
}

export function checkAgencyQuality(
  agency: { totalLaunchCount: number | null; successfulLaunches: number | null; failedLaunches: number | null },
  ownPastCount: number,
): QualityNote[] {
  const notes: QualityNote[] = [];
  const total = agency.totalLaunchCount ?? 0;
  const success = agency.successfulLaunches ?? 0;
  const failed = agency.failedLaunches ?? 0;
  if (success + failed > total) {
    notes.push({ level: "warn", key: "inconsistent", params: { success, failed, total } });
  }
  if (getState("history_done") && total > 0) {
    const diff = Math.abs(total - ownPastCount);
    if (diff > Math.max(2, total * 0.1)) {
      notes.push({ level: "warn", key: "dbMismatch", params: { ll2: total, own: ownPastCount } });
    }
  }
  commonChecks(notes);
  return notes;
}
