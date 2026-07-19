// Manueller Sync-Lauf (identisch zum stündlichen Cron-Lauf).
// Aufruf: npm run sync

import "@/lib/load-env";
import { runHourlySync } from "@/sync/run";

runHourlySync()
  .then(() => console.log("Sync fertig."))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
