// Orchestrierung der Sync-Läufe. Jeder Schritt wird einzeln in sync_log protokolliert,
// sodass ein Fehler in einer Quelle die anderen nicht blockiert.

import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { syncLog } from "@/db/schema";
import {
  backfillHistoryStep,
  refreshStats,
  syncLaunchDelta,
  syncUpcomingWindow,
} from "./launches";
import { prodBudgetRemaining } from "@/lib/ll2";
import { syncNews } from "./news";
import { syncFeeds } from "./feeds";
import { syncSpaceObjects } from "./objects";
import { syncYouTube } from "./youtube";
import { getState, loggedRun, setState } from "./state";

const UPCOMING_KEY = "ll2_last_upcoming_refresh";
const SIX_HOURS = 6 * 60 * 60 * 1000;

export async function runHourlySync(): Promise<void> {
  console.log(`[sync] Stunden-Sync gestartet ${new Date().toISOString()}`);

  await loggedRun("ll2_delta", syncLaunchDelta);

  const lastUpcoming = getState(UPCOMING_KEY);
  if (!lastUpcoming || Date.now() - new Date(lastUpcoming).getTime() > SIX_HOURS) {
    const ok = await loggedRun("ll2_upcoming", syncUpcomingWindow);
    if (ok) setState(UPCOMING_KEY, new Date().toISOString());
  }

  // Restbudget für den schrittweisen Historien-Import nutzen (2 Requests Reserve)
  const spare = Math.min(6, prodBudgetRemaining() - 2);
  if (spare > 0) {
    await loggedRun("ll2_history", () => backfillHistoryStep(spare));
  }

  // Täglich: Raketen-/Agentur-Statistiken vom Dev-Spiegel (kostet kein Prod-Budget)
  const STATS_KEY = "stats_last_refresh";
  const lastStats = getState(STATS_KEY);
  if (!lastStats || Date.now() - new Date(lastStats).getTime() > 24 * 60 * 60 * 1000) {
    const ok = await loggedRun("ll2_stats", refreshStats);
    await loggedRun("objects", syncSpaceObjects);
    if (ok) setState(STATS_KEY, new Date().toISOString());
  }

  await loggedRun("snapi", syncNews);
  await loggedRun("feeds", syncFeeds);
  await loggedRun("youtube", syncYouTube);

  console.log(`[sync] Stunden-Sync beendet ${new Date().toISOString()}`);
}

// Zeitpunkt des letzten erfolgreichen LL2-Syncs (für die "aktualisiert vor X min"-Anzeige)
export function lastSuccessfulSync(): string | null {
  const row = db
    .select()
    .from(syncLog)
    .where(eq(syncLog.ok, 1))
    .orderBy(desc(syncLog.id))
    .limit(1)
    .get();
  return row?.finishedAt ?? null;
}
