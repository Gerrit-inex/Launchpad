import type { Metadata } from "next";
import { siteUrl } from "./site";

// Einheitliche Metadaten je Seite: Canonical, hreflang-Alternates (de/en),
// OpenGraph und Twitter-Card. `path` ist der Pfad OHNE Sprachpräfix ("/launch/xyz").
export function pageMeta(opts: {
  locale: string;
  path: string;
  title?: string;
  description?: string;
  image?: string | null;
}): Metadata {
  const base = siteUrl();
  const clean = opts.path === "/" ? "" : opts.path;
  const url = `${base}/${opts.locale}${clean}`;
  return {
    ...(opts.title ? { title: opts.title } : {}),
    ...(opts.description ? { description: opts.description } : {}),
    alternates: {
      canonical: url,
      languages: {
        de: `${base}/de${clean}`,
        en: `${base}/en${clean}`,
        "x-default": `${base}/de${clean}`,
      },
    },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url,
      siteName: "Launchpad",
      type: "website",
      locale: opts.locale === "de" ? "de_DE" : "en_US",
      alternateLocale: opts.locale === "de" ? "en_US" : "de_DE",
      ...(opts.image ? { images: [{ url: opts.image }] } : {}),
    },
    twitter: {
      card: opts.image ? "summary_large_image" : "summary",
      title: opts.title,
      description: opts.description,
    },
  };
}

// JSON-LD-Objekt für einen Raketenstart als schema.org-Event
// (Chance auf Google-Rich-Results mit Datum & Ort)
export function launchEventJsonLd(opts: {
  name: string;
  description: string | null;
  startDate: string | null;
  statusAbbrev: string | null;
  image: string | null;
  url: string;
  padName: string | null;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  providerName: string | null;
}): object {
  const eventStatus =
    opts.statusAbbrev === "Hold"
      ? "https://schema.org/EventPostponed"
      : "https://schema.org/EventScheduled";
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: opts.name,
    ...(opts.description ? { description: opts.description } : {}),
    ...(opts.startDate ? { startDate: opts.startDate } : {}),
    eventStatus,
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    ...(opts.image ? { image: [opts.image] } : {}),
    url: opts.url,
    location: {
      "@type": "Place",
      name: opts.padName ?? opts.locationName ?? "Launch Site",
      ...(opts.locationName ? { address: opts.locationName } : {}),
      ...(opts.latitude != null && opts.longitude != null
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: opts.latitude,
              longitude: opts.longitude,
            },
          }
        : {}),
    },
    ...(opts.providerName
      ? { organizer: { "@type": "Organization", name: opts.providerName } }
      : {}),
  };
}

export function websiteJsonLd(): object {
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Launchpad",
    url: base,
    potentialAction: {
      "@type": "SearchAction",
      target: `${base}/de/launches?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}
