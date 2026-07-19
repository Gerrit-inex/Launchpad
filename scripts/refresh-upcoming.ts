// Erzwingt eine sofortige Auffrischung der nächsten 100 Starts (1 LL2-Request).
// Aufruf: npx tsx scripts/refresh-upcoming.ts

import "@/lib/load-env";
import { syncUpcomingWindow } from "@/sync/launches";
import { loggedRun } from "@/sync/state";

loggedRun("ll2_upcoming", syncUpcomingWindow).then((r) =>
  console.log(r ? `OK: ${r.items} Starts aufgefrischt` : "Fehlgeschlagen (siehe sync_log)"),
);
