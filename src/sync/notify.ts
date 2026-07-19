// Versand der E-Mail-Benachrichtigungen: Verschiebungs-Alarme und
// Start-Erinnerungen (24h / 1h). Läuft alle 10 Minuten; Dedup über
// sent_notifications garantiert, dass niemand doppelt gemailt wird.

import { and, eq, gt, isNotNull, lt } from "drizzle-orm";
import { db } from "@/db";
import {
  launchCrew,
  launches,
  netChanges,
  sentNotifications,
  subscribers,
} from "@/db/schema";
import { mailEnabled, sendMail } from "@/lib/brevo";
import { delayMail, reminderMail } from "@/lib/mails";
import { siteUrl } from "@/lib/site";
import { isVaguePrecision } from "@/lib/time";
import { getState, setState, type RunResult } from "./state";

interface Prefs {
  providers?: number[] | null;
  crewedOnly?: boolean;
  remind24h?: boolean;
  remind1h?: boolean;
  delayAlerts?: boolean;
}

type Subscriber = typeof subscribers.$inferSelect;
type Launch = typeof launches.$inferSelect;

function parsePrefs(s: Subscriber): Prefs {
  try {
    return JSON.parse(s.prefs) as Prefs;
  } catch {
    return {};
  }
}

function isCrewed(launchId: string): boolean {
  return (
    db.select().from(launchCrew).where(eq(launchCrew.launchId, launchId)).limit(1).get() !==
    undefined
  );
}

function matches(prefs: Prefs, launch: Launch): boolean {
  if (prefs.providers && prefs.providers.length > 0) {
    if (!launch.providerId || !prefs.providers.includes(launch.providerId)) return false;
  }
  if (prefs.crewedOnly && !isCrewed(launch.id)) return false;
  return true;
}

function alreadySent(subscriberId: number, launchId: string, type: string): boolean {
  return (
    db
      .select()
      .from(sentNotifications)
      .where(
        and(
          eq(sentNotifications.subscriberId, subscriberId),
          eq(sentNotifications.launchId, launchId),
          eq(sentNotifications.type, type),
        ),
      )
      .get() !== undefined
  );
}

function markSent(subscriberId: number, launchId: string, type: string): void {
  db.insert(sentNotifications)
    .values({ subscriberId, launchId, type, sentAt: new Date().toISOString() })
    .onConflictDoNothing()
    .run();
}

function unsubUrl(s: Subscriber): string {
  return `${siteUrl()}/api/unsubscribe?token=${s.token}`;
}

const MIN_DELAY_MS = 15 * 60 * 1000;

export async function runNotifications(): Promise<RunResult> {
  if (!mailEnabled()) {
    return { items: 0, requests: 0, message: "BREVO_API_KEY fehlt — übersprungen" };
  }
  const confirmed = db
    .select()
    .from(subscribers)
    .where(isNotNull(subscribers.confirmedAt))
    .all();
  if (confirmed.length === 0) return { items: 0, requests: 0, message: "keine Abonnenten" };

  let sent = 0;
  const errors: string[] = [];
  const nowIso = new Date().toISOString();
  const now = Date.now();

  // --- 1. Verschiebungs-Alarme (neue net_changes seit letztem Lauf) ---
  const cursor = getState("notify_delay_cursor") ?? nowIso;
  const changes = db
    .select()
    .from(netChanges)
    .where(gt(netChanges.detectedAt, cursor))
    .all();
  setState("notify_delay_cursor", nowIso);

  for (const change of changes) {
    if (!change.oldNet || !change.newNet) continue;
    const diff = Math.abs(new Date(change.newNet).getTime() - new Date(change.oldNet).getTime());
    if (diff < MIN_DELAY_MS) continue;
    const launch = db.select().from(launches).where(eq(launches.id, change.launchId)).get();
    if (!launch || !launch.net || launch.net <= nowIso) continue;
    // Platzhalter-Termine (Monatsgenauigkeit) erzeugen keine Alarme
    if (isVaguePrecision(launch.netPrecision)) continue;

    for (const sub of confirmed) {
      const prefs = parsePrefs(sub);
      if (prefs.delayAlerts === false) continue;
      if (!matches(prefs, launch)) continue;
      const type = `delay:${change.newNet}`;
      if (alreadySent(sub.id, launch.id, type)) continue;
      try {
        const mail = delayMail(sub.locale, sub.timezone, launch, change.oldNet, change.newNet, unsubUrl(sub));
        await sendMail(sub.email, mail.subject, mail.html);
        markSent(sub.id, launch.id, type);
        sent++;
      } catch (err) {
        errors.push(`delay->${sub.id}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // --- 2. Erinnerungen 24h / 1h vor dem Start ---
  for (const [hours, type, prefKey] of [
    [24, "remind24", "remind24h"],
    [1, "remind1", "remind1h"],
  ] as const) {
    const upcoming = db
      .select()
      .from(launches)
      .where(
        and(
          gt(launches.net, nowIso),
          lt(launches.net, new Date(now + hours * 3_600_000).toISOString()),
        ),
      )
      .all()
      .filter((l) => !isVaguePrecision(l.netPrecision));

    for (const launch of upcoming) {
      for (const sub of confirmed) {
        const prefs = parsePrefs(sub);
        if (prefs[prefKey] === false) continue;
        if (!matches(prefs, launch)) continue;
        if (alreadySent(sub.id, launch.id, type)) continue;
        try {
          const mail = reminderMail(sub.locale, sub.timezone, launch, launch.net!, hours, unsubUrl(sub));
          await sendMail(sub.email, mail.subject, mail.html);
          markSent(sub.id, launch.id, type);
          sent++;
        } catch (err) {
          errors.push(`${type}->${sub.id}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }
  }

  return {
    items: sent,
    requests: sent,
    message: errors.length > 0 ? `Fehler: ${errors.slice(0, 3).join("; ")}` : undefined,
  };
}

// Dedup-Einträge alter Starts gelegentlich aufräumen (Tabelle klein halten)
export function pruneOldNotifications(): void {
  const cutoff = new Date(Date.now() - 90 * 24 * 3_600_000).toISOString();
  db.delete(sentNotifications).where(lt(sentNotifications.sentAt, cutoff)).run();
}
