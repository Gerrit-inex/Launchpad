// Initial-Import: Astronauten + aktueller Datenbestand vom LL2-Dev-Spiegel
// sowie die letzten News. Die volle Start-Historie (~8.000 Starts) liegt nur
// auf der Produktions-API (15 Req/Std) und wird automatisch vom stündlichen
// Sync schrittweise nachgeladen ("Trickle-Backfill", ~600 Starts/Stunde).
// Bei Abbruch einfach erneut starten — der Offset-Cursor wird gespeichert.
// Aufruf: npm run backfill

import "@/lib/load-env";
import {
  backfillAstronauts,
  backfillHistoryStep,
  backfillLaunches,
} from "@/sync/launches";
import { syncNews } from "@/sync/news";
import { loggedRun } from "@/sync/state";

async function main() {
  console.log("Backfill: Starts (lldev, kann einige Minuten dauern) ...");
  await loggedRun("backfill_launches", () =>
    backfillLaunches((done, total) => {
      if (done % 1000 < 100) console.log(`  Starts: ${done}/${total}`);
    }),
  );

  console.log("Backfill: Astronauten ...");
  await loggedRun("backfill_astronauts", () =>
    backfillAstronauts((done, total) => {
      if (done % 200 < 100) console.log(`  Astronauten: ${done}/${total}`);
    }),
  );

  console.log("Backfill: News-Artikel (letzte 500) ...");
  await loggedRun("snapi", syncNews);

  console.log("Backfill: erste Tranche der Start-Historie (Produktions-API) ...");
  await loggedRun("ll2_history", () => backfillHistoryStep(6));

  console.log(
    "Backfill abgeschlossen. Die restliche Historie lädt der stündliche Sync " +
      "automatisch nach (~600 Starts/Stunde, Fortschritt siehe sync_log).",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
