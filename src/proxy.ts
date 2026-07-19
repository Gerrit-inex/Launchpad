import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

// /admin, /de/admin, /en/admin — inkl. der Server-Action-POSTs auf diese Pfade
const ADMIN_PATH = /^\/(?:(?:de|en)\/)?admin(?:\/|$)/;

export default function proxy(req: NextRequest) {
  if (ADMIN_PATH.test(req.nextUrl.pathname)) {
    const password = process.env.ADMIN_PASSWORD;

    if (!password) {
      // Ohne gesetztes Passwort: im Produktivbetrieb komplett sperren,
      // lokal in der Entwicklung offen lassen
      if (process.env.NODE_ENV === "production") {
        return new NextResponse(
          "Admin ist deaktiviert. Setze ADMIN_PASSWORD in der .env, um ihn zu aktivieren.",
          { status: 503 },
        );
      }
    } else {
      const expected = "Basic " + btoa(`admin:${password}`);
      if (req.headers.get("authorization") !== expected) {
        // Bei Prefetch-Anfragen (Next lädt Links im Hintergrund vor) KEINE
        // WWW-Authenticate-Antwort senden — sonst poppt der Browser-Login
        // ungefragt auf jeder Seite auf
        const isPrefetch =
          req.headers.get("next-router-prefetch") !== null ||
          req.headers.get("purpose") === "prefetch" ||
          req.headers.get("sec-purpose")?.includes("prefetch");
        return new NextResponse("Authentifizierung erforderlich", {
          status: 401,
          headers: isPrefetch
            ? {}
            : { "WWW-Authenticate": 'Basic realm="Launchpad Admin", charset="UTF-8"' },
        });
      }
    }
  }
  return intl(req);
}

export const config = {
  // Alles außer API-Routen, Next-Interna und statischen Dateien
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
