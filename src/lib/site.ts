// Absolute Basis-URL der Website — für Sitemap, Canonical-URLs und OpenGraph.
// Reihenfolge: SITE_URL > DOMAIN (Docker-Deployment) > localhost (Entwicklung)
export function siteUrl(): string {
  const raw =
    process.env.SITE_URL ??
    (process.env.DOMAIN ? `https://${process.env.DOMAIN}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}
