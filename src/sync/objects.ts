// Raumfahrt-Objekte: kuratierte Stammdaten einspielen und Bahndaten
// für Erdorbit-Objekte täglich von CelesTrak (NORAD GP-Daten) auffrischen.

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { spaceObjects } from "@/db/schema";
import { SPACE_OBJECTS } from "@/data/space-objects";
import type { RunResult } from "./state";

const MU = 398600.4418; // km³/s² (Erde)
const EARTH_RADIUS = 6378.137; // km (Äquator)

interface GpRecord {
  OBJECT_NAME?: string;
  EPOCH?: string;
  MEAN_MOTION?: number;
  ECCENTRICITY?: number;
  INCLINATION?: number;
}

// Aus mittlerer Bewegung + Exzentrizität Umlaufzeit und Bahnhöhen berechnen
function deriveOrbit(gp: GpRecord) {
  const n = Number(gp.MEAN_MOTION);
  const e = Number(gp.ECCENTRICITY);
  if (!Number.isFinite(n) || n <= 0) return null;
  const periodSec = 86400 / n;
  const a = Math.cbrt(MU * (periodSec / (2 * Math.PI)) ** 2);
  return {
    periodMinutes: Math.round((periodSec / 60) * 10) / 10,
    apogeeKm: Math.round(a * (1 + e) - EARTH_RADIUS),
    perigeeKm: Math.round(a * (1 - e) - EARTH_RADIUS),
    inclination: Number.isFinite(Number(gp.INCLINATION)) ? Number(gp.INCLINATION) : null,
    orbitEpoch: gp.EPOCH ?? null,
  };
}

function seedObjects(): number {
  let n = 0;
  for (const o of SPACE_OBJECTS) {
    const row = {
      slug: o.slug,
      name: o.name,
      type: o.type,
      noradId: o.noradId ?? null,
      cospar: o.cospar ?? null,
      launchDate: o.launchDate ?? null,
      agencyName: o.agencyName ?? null,
      status: o.status,
      orbitDe: o.orbit.de,
      orbitEn: o.orbit.en,
      descriptionDe: o.description.de,
      descriptionEn: o.description.en,
      wikiDe: o.wiki.de,
      wikiEn: o.wiki.en,
    };
    // Live-Bahndaten nicht überschreiben — nur Stammdaten aktualisieren
    db.insert(spaceObjects)
      .values(row)
      .onConflictDoUpdate({ target: spaceObjects.slug, set: row })
      .run();
    n++;
  }
  return n;
}

export async function syncSpaceObjects(): Promise<RunResult> {
  const seeded = seedObjects();
  let requests = 0;
  const errors: string[] = [];

  const withNorad = db.select().from(spaceObjects).all().filter((o) => o.noradId);
  for (const obj of withNorad) {
    try {
      const res = await fetch(
        `https://celestrak.org/NORAD/elements/gp.php?CATNR=${obj.noradId}&FORMAT=json`,
        { headers: { "User-Agent": "Launchpad/1.0" }, cache: "no-store" },
      );
      requests++;
      if (!res.ok) {
        errors.push(`${obj.slug}: HTTP ${res.status}`);
        continue;
      }
      const text = await res.text();
      if (!text.trim().startsWith("[")) {
        errors.push(`${obj.slug}: kein GP-Datensatz`);
        continue;
      }
      const gp = (JSON.parse(text) as GpRecord[])[0];
      const orbit = gp ? deriveOrbit(gp) : null;
      if (!orbit) continue;
      db.update(spaceObjects)
        .set({ ...orbit, orbitUpdatedAt: new Date().toISOString() })
        .where(eq(spaceObjects.slug, obj.slug))
        .run();
    } catch (err) {
      errors.push(`${obj.slug}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return {
    items: seeded,
    requests,
    message: errors.length > 0 ? `Fehler: ${errors.join("; ")}` : undefined,
  };
}
