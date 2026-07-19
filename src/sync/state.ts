import { eq } from "drizzle-orm";
import { db } from "@/db";
import { syncLog, syncState } from "@/db/schema";

export function getState(key: string): string | null {
  const row = db.select().from(syncState).where(eq(syncState.key, key)).get();
  return row?.value ?? null;
}

export function setState(key: string, value: string): void {
  db.insert(syncState)
    .values({ key, value })
    .onConflictDoUpdate({ target: syncState.key, set: { value } })
    .run();
}

export interface RunResult {
  items: number;
  requests: number;
  message?: string;
}

// Führt einen Sync-Schritt aus und protokolliert ihn in sync_log
export async function loggedRun(
  source: string,
  fn: () => Promise<RunResult>,
): Promise<RunResult | null> {
  const startedAt = new Date().toISOString();
  try {
    const result = await fn();
    db.insert(syncLog)
      .values({
        source,
        startedAt,
        finishedAt: new Date().toISOString(),
        ok: 1,
        message: result.message ?? null,
        items: result.items,
        requests: result.requests,
      })
      .run();
    return result;
  } catch (err) {
    db.insert(syncLog)
      .values({
        source,
        startedAt,
        finishedAt: new Date().toISOString(),
        ok: 0,
        message: err instanceof Error ? err.message : String(err),
        items: 0,
        requests: 0,
      })
      .run();
    console.error(`[sync:${source}]`, err);
    return null;
  }
}
