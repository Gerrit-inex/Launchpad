// Nur Medien synchronisieren: RSS-Feeds + YouTube (kostet keine LL2-Requests).
// Aufruf: npm run sync:youtube

import "@/lib/load-env";
import { syncYouTube } from "@/sync/youtube";
import { syncFeeds } from "@/sync/feeds";
import { loggedRun } from "@/sync/state";

async function main() {
  const feeds = await loggedRun("feeds", syncFeeds);
  console.log(feeds ? `Feeds: ${feeds.items} Artikel${feeds.message ? ` (${feeds.message})` : ""}` : "Feeds fehlgeschlagen");
  const yt = await loggedRun("youtube", syncYouTube);
  console.log(yt ? `YouTube: ${yt.items} Suchen, ${yt.message}` : "YouTube fehlgeschlagen");
}
main();
