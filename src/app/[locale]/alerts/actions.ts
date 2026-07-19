"use server";

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { mailEnabled, sendMail } from "@/lib/brevo";
import { confirmMail } from "@/lib/mails";
import { siteUrl } from "@/lib/site";
import { isValidTimeZone } from "@/lib/time";

export async function subscribeAction(formData: FormData): Promise<void> {
  const locale = formData.get("locale") === "en" ? "en" : "de";
  const back = (status: string) => redirect(`/${locale}/alerts?sub=${status}`);

  if (!mailEnabled()) back("unavailable");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) back("invalid");

  const tzRaw = String(formData.get("timezone") ?? "Europe/Berlin");
  const timezone = isValidTimeZone(tzRaw) ? tzRaw : "Europe/Berlin";
  const providers = formData
    .getAll("providers")
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0);
  const prefs = {
    providers: providers.length > 0 ? providers : null,
    crewedOnly: formData.get("crewedOnly") === "on",
    remind24h: formData.get("remind24h") === "on",
    remind1h: formData.get("remind1h") === "on",
    delayAlerts: formData.get("delayAlerts") === "on",
  };

  const existing = db.select().from(subscribers).where(eq(subscribers.email, email)).get();
  let token: string;
  let alreadyConfirmed = false;
  if (existing) {
    token = existing.token;
    alreadyConfirmed = existing.confirmedAt !== null;
    db.update(subscribers)
      .set({ prefs: JSON.stringify(prefs), locale, timezone })
      .where(eq(subscribers.id, existing.id))
      .run();
  } else {
    token = randomBytes(24).toString("base64url");
    db.insert(subscribers)
      .values({
        email,
        token,
        locale,
        timezone,
        prefs: JSON.stringify(prefs),
        createdAt: new Date().toISOString(),
      })
      .run();
  }

  if (alreadyConfirmed) back("updated");

  try {
    const mail = confirmMail(locale, `${siteUrl()}/api/confirm?token=${token}`);
    await sendMail(email, mail.subject, mail.html);
  } catch (err) {
    console.error("[subscribe]", err);
    back("error");
  }
  back("sent");
}
