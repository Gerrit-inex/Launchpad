// HTML-Vorlagen für alle Benachrichtigungs-Mails (de/en).

import { fmtWeekdayDateTime } from "./time";
import { siteUrl } from "./site";

function shell(content: string, footerLinks: string): string {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#0f172a;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:24px">
  <div style="font-size:20px;font-weight:bold;color:#ffffff;padding-bottom:16px">🚀 Launchpad</div>
  <div style="background:#1e293b;border-radius:12px;padding:24px;color:#e2e8f0;font-size:15px;line-height:1.6">
    ${content}
  </div>
  <div style="padding-top:16px;font-size:12px;color:#64748b;text-align:center">
    ${footerLinks}
  </div>
</div>
</body></html>`;
}

function button(url: string, label: string): string {
  return `<div style="padding:16px 0"><a href="${url}" style="background:#0284c7;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block">${label}</a></div>`;
}

export function confirmMail(locale: string, confirmUrl: string): { subject: string; html: string } {
  if (locale === "en") {
    return {
      subject: "Confirm your Launchpad notifications",
      html: shell(
        `<p>Hi!</p><p>Please confirm that you want to receive launch reminders and reschedule alerts from <b>launchpad.earth</b>:</p>
         ${button(confirmUrl, "Confirm notifications")}
         <p style="color:#94a3b8;font-size:13px">If you didn't request this, just ignore this email — nothing will be sent.</p>`,
        `launchpad.earth`,
      ),
    };
  }
  return {
    subject: "Bestätige deine Launchpad-Benachrichtigungen",
    html: shell(
      `<p>Hallo!</p><p>Bitte bestätige, dass du Start-Erinnerungen und Verschiebungs-Alarme von <b>launchpad.earth</b> erhalten möchtest:</p>
       ${button(confirmUrl, "Benachrichtigungen bestätigen")}
       <p style="color:#94a3b8;font-size:13px">Falls du das nicht angefordert hast, ignoriere diese Mail einfach — es wird nichts versendet.</p>`,
      `launchpad.earth`,
    ),
  };
}

interface LaunchInfo {
  name: string;
  slug: string | null;
  id: string;
  providerName: string | null;
}

function launchUrl(locale: string, l: LaunchInfo): string {
  return `${siteUrl()}/${locale}/launch/${l.slug ?? l.id}`;
}

function unsubFooter(locale: string, unsubUrl: string): string {
  return locale === "en"
    ? `<a href="${unsubUrl}" style="color:#64748b">Unsubscribe</a> · launchpad.earth`
    : `<a href="${unsubUrl}" style="color:#64748b">Abmelden</a> · launchpad.earth`;
}

export function delayMail(
  locale: string,
  tz: string,
  l: LaunchInfo,
  oldNet: string,
  newNet: string,
  unsubUrl: string,
): { subject: string; html: string } {
  const oldStr = fmtWeekdayDateTime(oldNet, tz, locale);
  const newStr = fmtWeekdayDateTime(newNet, tz, locale);
  if (locale === "en") {
    return {
      subject: `🔀 Rescheduled: ${l.name}`,
      html: shell(
        `<p><b>${l.name}</b>${l.providerName ? ` (${l.providerName})` : ""} has been rescheduled:</p>
         <p><span style="color:#94a3b8;text-decoration:line-through">${oldStr}</span><br><b style="color:#38bdf8;font-size:17px">${newStr}</b><br><span style="color:#94a3b8;font-size:13px">(your time zone: ${tz})</span></p>
         ${button(launchUrl(locale, l), "Launch details & livestream")}`,
        unsubFooter(locale, unsubUrl),
      ),
    };
  }
  return {
    subject: `🔀 Verschoben: ${l.name}`,
    html: shell(
      `<p><b>${l.name}</b>${l.providerName ? ` (${l.providerName})` : ""} wurde verschoben:</p>
       <p><span style="color:#94a3b8;text-decoration:line-through">${oldStr}</span><br><b style="color:#38bdf8;font-size:17px">${newStr}</b><br><span style="color:#94a3b8;font-size:13px">(deine Zeitzone: ${tz})</span></p>
       ${button(launchUrl(locale, l), "Zum Start & Livestream")}`,
      unsubFooter(locale, unsubUrl),
    ),
  };
}

export function reminderMail(
  locale: string,
  tz: string,
  l: LaunchInfo,
  net: string,
  hours: 24 | 1,
  unsubUrl: string,
): { subject: string; html: string } {
  const when = fmtWeekdayDateTime(net, tz, locale);
  if (locale === "en") {
    return {
      subject: hours === 1 ? `🚀 Launching soon: ${l.name}` : `🗓️ Tomorrow: ${l.name}`,
      html: shell(
        `<p><b>${l.name}</b>${l.providerName ? ` (${l.providerName})` : ""} ${hours === 1 ? "launches in about an hour" : "launches in about 24 hours"}:</p>
         <p><b style="color:#38bdf8;font-size:17px">${when}</b><br><span style="color:#94a3b8;font-size:13px">(your time zone: ${tz})</span></p>
         ${button(launchUrl(locale, l), hours === 1 ? "Watch livestream" : "Launch details")}`,
        unsubFooter(locale, unsubUrl),
      ),
    };
  }
  return {
    subject: hours === 1 ? `🚀 Gleich geht's los: ${l.name}` : `🗓️ Morgen: ${l.name}`,
    html: shell(
      `<p><b>${l.name}</b>${l.providerName ? ` (${l.providerName})` : ""} ${hours === 1 ? "startet in etwa einer Stunde" : "startet in etwa 24 Stunden"}:</p>
       <p><b style="color:#38bdf8;font-size:17px">${when}</b><br><span style="color:#94a3b8;font-size:13px">(deine Zeitzone: ${tz})</span></p>
       ${button(launchUrl(locale, l), hours === 1 ? "Livestream ansehen" : "Zum Start")}`,
      unsubFooter(locale, unsubUrl),
    ),
  };
}
