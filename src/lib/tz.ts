import "server-only";
import { cookies } from "next/headers";
import { isValidTimeZone } from "./time";

export const TZ_COOKIE = "tz";

// Vom Nutzer gewählte Zeitzone (Cookie); Fallback UTC, bis der Client
// beim ersten Besuch die Browser-Zeitzone gesetzt hat.
export async function getUserTimeZone(): Promise<string> {
  const raw = (await cookies()).get(TZ_COOKIE)?.value;
  if (raw) {
    const tz = decodeURIComponent(raw);
    if (isValidTimeZone(tz)) return tz;
  }
  return "UTC";
}
