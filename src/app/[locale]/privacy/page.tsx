import { getLocale } from "next-intl/server";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

// ⚠️ Vorlage — Platzhalter ausfüllen. Ersetzt keine Rechtsberatung.
export default async function PrivacyPage() {
  const locale = await getLocale();
  const de = locale === "de";

  if (!de) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 text-slate-300">
        <h1 className="text-2xl font-bold text-white">Privacy Policy</h1>
        <p className="text-sm text-slate-500">
          Controller: GHDT GmbH, Am Lindenbaum 9, 53639 Königswinter, Germany,
          g.alfter@inexterior-design.de
        </p>
        <h2 className="text-lg font-semibold text-white">Hosting</h2>
        <p>
          This site is hosted by Hetzner Online GmbH (Germany). Server logs (IP address,
          timestamp, requested page) are processed to operate the site securely (Art. 6(1)(f)
          GDPR) and deleted automatically.
        </p>
        <h2 className="text-lg font-semibold text-white">Analytics</h2>
        <p>
          We use a self-hosted instance of Umami — cookie-free, without cross-site tracking.
          IP addresses are not stored; no personal profiles are created.
        </p>
        <h2 className="text-lg font-semibold text-white">Email notifications</h2>
        <p>
          If you subscribe to launch notifications, we store your email address, time zone and
          preferences (Art. 6(1)(a) GDPR, double opt-in). Emails are sent via Brevo (Sendinblue
          GmbH, EU). You can unsubscribe at any time via the link in every email; your data is
          then deleted.
        </p>
        <h2 className="text-lg font-semibold text-white">External content</h2>
        <p>
          Pages embed images from external sources (The Space Devs, YouTube thumbnails, news
          sites). When displayed, your browser contacts those servers. Links to YouTube,
          news sites and livestreams lead to third-party services with their own policies.
        </p>
        <h2 className="text-lg font-semibold text-white">Your rights</h2>
        <p>
          You have the right to access, rectification, erasure, restriction and data
          portability, and to lodge a complaint with a supervisory authority. Contact:
          g.alfter@inexterior-design.de.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 text-slate-300">
      <h1 className="text-2xl font-bold text-white">Datenschutzerklärung</h1>
      <p className="text-sm text-slate-500">
        Verantwortlicher: GHDT GmbH, Am Lindenbaum 9, 53639 Königswinter,
        g.alfter@inexterior-design.de
      </p>
      <h2 className="text-lg font-semibold text-white">Hosting</h2>
      <p>
        Diese Website wird bei der Hetzner Online GmbH (Deutschland) gehostet. Beim Aufruf
        werden Server-Logdaten (IP-Adresse, Zeitpunkt, aufgerufene Seite) zum sicheren Betrieb
        der Seite verarbeitet (Art. 6 Abs. 1 lit. f DSGVO) und automatisch gelöscht.
      </p>
      <h2 className="text-lg font-semibold text-white">Besucherstatistik</h2>
      <p>
        Wir nutzen eine selbst gehostete Instanz von Umami — ohne Cookies und ohne
        seitenübergreifendes Tracking. IP-Adressen werden nicht gespeichert, es werden keine
        Nutzerprofile erstellt. Die Daten verlassen unseren Server nicht.
      </p>
      <h2 className="text-lg font-semibold text-white">E-Mail-Benachrichtigungen</h2>
      <p>
        Wenn du Start-Benachrichtigungen abonnierst, speichern wir deine E-Mail-Adresse,
        Zeitzone und Einstellungen (Art. 6 Abs. 1 lit. a DSGVO, Double-Opt-in). Der Versand
        erfolgt über Brevo (Sendinblue GmbH, EU-Server). Du kannst dich jederzeit über den Link
        in jeder Mail abmelden — deine Daten werden dann gelöscht.
      </p>
      <h2 className="text-lg font-semibold text-white">Externe Inhalte</h2>
      <p>
        Unsere Seiten binden Bilder externer Quellen ein (The Space Devs, YouTube-Vorschaubilder,
        News-Seiten). Beim Anzeigen kontaktiert dein Browser deren Server. Links zu YouTube,
        News-Seiten und Livestreams führen zu Drittanbietern mit eigenen Datenschutzbestimmungen.
      </p>
      <h2 className="text-lg font-semibold text-white">Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung
        und Datenübertragbarkeit sowie ein Beschwerderecht bei einer Aufsichtsbehörde.
        Kontakt: g.alfter@inexterior-design.de.
      </p>
    </div>
  );
}
