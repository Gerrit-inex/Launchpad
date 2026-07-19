import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getUserTimeZone } from "@/lib/tz";
import { lastSuccessfulSync } from "@/sync/run";
import { siteUrl } from "@/lib/site";
import { fmtDateTime } from "@/lib/time";
import Header from "@/components/Header";
import { Link } from "@/i18n/navigation";
import "../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Launchpad", template: "%s · Launchpad" },
  description: "Alle Raketenstarts der Vergangenheit und Zukunft — immer aktuell.",
  applicationName: "Launchpad",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const tz = await getUserTimeZone();
  const t = await getTranslations("app");
  const lastSync = lastSuccessfulSync();

  // Umami-Besucherstatistik: cookielos & DSGVO-freundlich; lädt nur,
  // wenn UMAMI_WEBSITE_ID gesetzt ist (Produktion) — lokal kein Tracking
  const umamiId = process.env.UMAMI_WEBSITE_ID;
  const umamiHost = process.env.DOMAIN ? `stats.${process.env.DOMAIN}` : null;

  return (
    <html lang={locale}>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        {umamiId && umamiHost && (
          <script
            defer
            src={`https://${umamiHost}/script.js`}
            data-website-id={umamiId}
          />
        )}
        <NextIntlClientProvider>
          <Header tz={tz} />
          <main className="mx-auto min-h-[75vh] w-full max-w-6xl px-4 py-8">{children}</main>
          <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
            <p className="mb-1 space-x-3">
              <Link href="/alerts" className="hover:text-slate-300">
                🔔 {t("footerAlerts")}
              </Link>
              <Link href="/imprint" className="hover:text-slate-300">
                {t("footerImprint")}
              </Link>
              <Link href="/privacy" className="hover:text-slate-300">
                {t("footerPrivacy")}
              </Link>
            </p>
            <p>{t("dataSources")}</p>
            <p className="mt-1">
              {t("lastUpdated", {
                time: lastSync ? fmtDateTime(lastSync, tz, locale) : t("never"),
              })}
              {" · "}
              {t("tagline")}
            </p>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
