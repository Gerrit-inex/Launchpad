// Startet den stündlichen Sync im Next.js-Serverprozess (via instrumentation.ts).

import cron from "node-cron";
import { runHourlySync } from "./run";
import { getState } from "./state";

const globalForScheduler = globalThis as unknown as { __syncScheduled?: boolean };

export function startScheduler(): void {
  if (globalForScheduler.__syncScheduled) return;
  globalForScheduler.__syncScheduled = true;

  // Minute 5 jeder Stunde
  cron.schedule("5 * * * *", () => {
    runHourlySync().catch((err) => console.error("[sync] Lauf fehlgeschlagen", err));
  });

  // E-Mail-Benachrichtigungen alle 10 Minuten (Erinnerungen + Verschiebungen)
  cron.schedule("*/10 * * * *", async () => {
    try {
      const { runNotifications } = await import("./notify");
      const { loggedRun } = await import("./state");
      await loggedRun("notify", runNotifications);
    } catch (err) {
      console.error("[notify] Lauf fehlgeschlagen", err);
    }
  });

  // Beim Serverstart einmal sofort synchronisieren, wenn der letzte Lauf >1h her ist
  setTimeout(() => {
    try {
      const last = getState("ll2_last_sync");
      const stale = !last || Date.now() - new Date(last).getTime() > 60 * 60 * 1000;
      if (stale) {
        runHourlySync().catch((err) => console.error("[sync] Startlauf fehlgeschlagen", err));
      }
    } catch (err) {
      console.error("[sync] Scheduler-Start fehlgeschlagen", err);
    }
  }, 5000);

  console.log("[sync] Scheduler aktiv: stündlicher Sync zur Minute 5");
}
