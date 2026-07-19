// Client für die Launch Library 2 API (The Space Devs)
// Produktions-API: max. 15 Requests/Stunde (free tier) -> harter Limiter auf 12/Std.
// Dev-Spiegel (lldev): unlimitiert, Daten leicht veraltet -> nur für Backfill.

export const LL2_PROD = "https://ll.thespacedevs.com/2.3.0";
export const LL2_DEV = "https://lldev.thespacedevs.com/2.3.0";

const HOUR_MS = 60 * 60 * 1000;
const PROD_BUDGET_PER_HOUR = 12;

// Sliding-Window der Request-Zeitpunkte gegen die Produktions-API
const globalForLl2 = globalThis as unknown as { __ll2Requests?: number[] };
const prodRequests: number[] = (globalForLl2.__ll2Requests ??= []);

export function prodRequestsUsedLastHour(): number {
  const cutoff = Date.now() - HOUR_MS;
  while (prodRequests.length > 0 && prodRequests[0] < cutoff) prodRequests.shift();
  return prodRequests.length;
}

export function prodBudgetRemaining(): number {
  return Math.max(0, PROD_BUDGET_PER_HOUR - prodRequestsUsedLastHour());
}

export class Ll2RateLimitError extends Error {}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function ll2Fetch<T = unknown>(url: string): Promise<T> {
  const isProd = url.startsWith(LL2_PROD);
  if (isProd && prodBudgetRemaining() <= 0) {
    throw new Ll2RateLimitError(
      "LL2-Stundenbudget aufgebraucht — Sync wird beim nächsten Lauf fortgesetzt",
    );
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    if (isProd) prodRequests.push(Date.now());
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("retry-after") ?? "0");
      if (isProd) {
        // Serverseitiges Limit erreicht: nicht weiter hämmern
        throw new Ll2RateLimitError(`LL2 429, retry-after=${retryAfter}s`);
      }
      await sleep(Math.min(Math.max(retryAfter, 5), 60) * 1000);
      continue;
    }
    if (!res.ok) {
      if (res.status >= 500 && attempt < 2) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      throw new Error(`LL2 ${res.status} für ${url}`);
    }
    return (await res.json()) as T;
  }
  throw new Error(`LL2: zu viele Versuche für ${url}`);
}

// ---- Lose Typen für die Felder, die wir tatsächlich verwenden ----

export interface Ll2Paged<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// LL2 liefert `image` je nach Version als String oder als Objekt
export function imageUrl(img: unknown): string | null {
  if (!img) return null;
  if (typeof img === "string") return img;
  const o = img as { image_url?: string; thumbnail_url?: string };
  return o.image_url ?? o.thumbnail_url ?? null;
}

export function asName(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string") return v;
  const o = v as { name?: string };
  return o.name ?? null;
}
