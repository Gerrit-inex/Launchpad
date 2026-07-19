import { getLocale } from "next-intl/server";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

// ⚠️ Platzhalter [IN ECKIGEN KLAMMERN] vor Veröffentlichung ausfüllen!
export default async function ImprintPage() {
  const locale = await getLocale();
  const de = locale === "de";
  return (
    <div className="prose-invert mx-auto max-w-2xl space-y-4 text-slate-300">
      <h1 className="text-2xl font-bold text-white">{de ? "Impressum" : "Legal Notice"}</h1>
      <p className="text-sm text-slate-500">
        {de ? "Angaben gemäß § 5 DDG" : "Information pursuant to Sect. 5 German DDG"}
      </p>
      <p>
        GHDT GmbH
        <br />
        Am Lindenbaum 9
        <br />
        53639 Königswinter
        <br />
        Deutschland
      </p>
      <p>
        {de ? "Vertreten durch: " : "Represented by: "}Gerrit Jens Alfter
        <br />
        {de ? "Registergericht: " : "Register court: "}Amtsgericht Siegburg, HRB 18249
        <br />
        {de
          ? "Umsatzsteuer-ID gemäß § 27a UStG: "
          : "VAT ID pursuant to Sect. 27a German VAT Act: "}
        DE368591803
      </p>
      <p>{de ? "Kontakt" : "Contact"}: support@hotty-bbq.com</p>
      <p className="text-sm">
        {de
          ? "Alternative Streitbeilegung: Die Europäische Kommission stellt eine Plattform für die außergerichtliche Online-Streitbeilegung (OS-Plattform) bereit, aufrufbar unter "
          : "Alternative dispute resolution: The European Commission provides a platform for online dispute resolution (ODR), available at "}
        <a
          href="https://ec.europa.eu/odr"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-400 hover:underline"
        >
          https://ec.europa.eu/odr
        </a>
        .
      </p>
      <p className="text-sm text-slate-500">
        {de
          ? "Verantwortlich für den Inhalt: siehe oben. Datenquellen: Launch Library 2 (The Space Devs), Spaceflight News API, CelesTrak. Alle Angaben ohne Gewähr."
          : "Responsible for content: see above. Data sources: Launch Library 2 (The Space Devs), Spaceflight News API, CelesTrak. All information without guarantee."}
      </p>
    </div>
  );
}
