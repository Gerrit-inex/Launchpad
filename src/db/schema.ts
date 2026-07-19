import {
  sqliteTable,
  text,
  integer,
  real,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// Agenturen / Startanbieter (LL2 /agencies)
export const agencies = sqliteTable("agencies", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  abbrev: text("abbrev"),
  type: text("type"),
  countryCode: text("country_code"),
  description: text("description"),
  logoUrl: text("logo_url"),
  imageUrl: text("image_url"),
  infoUrl: text("info_url"),
  wikiUrl: text("wiki_url"),
  foundingYear: integer("founding_year"),
  administrator: text("administrator"),
  launchersText: text("launchers_text"),
  spacecraftText: text("spacecraft_text"),
  totalLaunchCount: integer("total_launch_count"),
  successfulLaunches: integer("successful_launches"),
  failedLaunches: integer("failed_launches"),
  pendingLaunches: integer("pending_launches"),
  consecutiveSuccessfulLaunches: integer("consecutive_successful_launches"),
});

// Raketen-Konfigurationen (LL2 rocket.configuration)
export const rocketConfigs = sqliteTable("rocket_configs", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  fullName: text("full_name"),
  family: text("family"),
  variant: text("variant"),
  description: text("description"),
  manufacturerName: text("manufacturer_name"),
  imageUrl: text("image_url"),
  infoUrl: text("info_url"),
  wikiUrl: text("wiki_url"),
  length: real("length"),
  diameter: real("diameter"),
  maidenFlight: text("maiden_flight"),
  leoCapacity: real("leo_capacity"),
  gtoCapacity: real("gto_capacity"),
  geoCapacity: real("geo_capacity"),
  ssoCapacity: real("sso_capacity"),
  launchCount: integer("launch_count"),
  successfulLaunches: integer("successful_launches"),
  failedLaunches: integer("failed_launches"),
  pendingLaunches: integer("pending_launches"),
  consecutiveSuccessfulLaunches: integer("consecutive_successful_launches"),
  attemptedLandings: integer("attempted_landings"),
  successfulLandings: integer("successful_landings"),
  failedLandings: integer("failed_landings"),
  active: integer("active"),
  reusable: integer("reusable"),
  minStage: integer("min_stage"),
  maxStage: integer("max_stage"),
  launchMass: real("launch_mass"),
  toThrust: real("to_thrust"),
  launchCost: real("launch_cost"),
  fastestTurnaround: text("fastest_turnaround"),
});

// Startrampen (LL2 pad)
export const pads = sqliteTable("pads", {
  id: integer("id").primaryKey(),
  name: text("name"),
  locationName: text("location_name"),
  countryCode: text("country_code"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  mapUrl: text("map_url"),
  mapImage: text("map_image"),
  totalLaunchCount: integer("total_launch_count"),
});

// Astronauten (LL2 /astronauts + Crew aus Launch-Details)
export const astronauts = sqliteTable("astronauts", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  status: text("status"),
  agencyName: text("agency_name"),
  nationality: text("nationality"),
  dateOfBirth: text("date_of_birth"),
  bio: text("bio"),
  profileImageUrl: text("profile_image_url"),
  wikiUrl: text("wiki_url"),
  inSpace: integer("in_space"),
  flightsCount: integer("flights_count"),
});

// Starts (LL2 /launches) — net/window als ISO-8601 UTC
export const launches = sqliteTable(
  "launches",
  {
    id: text("id").primaryKey(), // LL2-UUID
    slug: text("slug"),
    name: text("name").notNull(),
    statusId: integer("status_id"),
    statusName: text("status_name"),
    statusAbbrev: text("status_abbrev"),
    statusDescription: text("status_description"),
    net: text("net"),
    netPrecision: text("net_precision"),
    windowStart: text("window_start"),
    windowEnd: text("window_end"),
    imageUrl: text("image_url"),
    providerId: integer("provider_id"),
    providerName: text("provider_name"),
    providerType: text("provider_type"),
    rocketConfigId: integer("rocket_config_id"),
    padId: integer("pad_id"),
    missionId: integer("mission_id"),
    missionName: text("mission_name"),
    missionDescription: text("mission_description"),
    missionType: text("mission_type"),
    orbitName: text("orbit_name"),
    orbitAbbrev: text("orbit_abbrev"),
    webcastLive: integer("webcast_live").default(0),
    lastUpdated: text("last_updated"),
  },
  (t) => [
    index("launches_net_idx").on(t.net),
    index("launches_slug_idx").on(t.slug),
    index("launches_rocket_idx").on(t.rocketConfigId),
    index("launches_mission_idx").on(t.missionId),
    index("launches_provider_idx").on(t.providerId),
  ],
);

// Video-/Info-Links eines Starts (LL2 vid_urls / info_urls) — inkl. Livestreams
export const launchMedia = sqliteTable(
  "launch_media",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    launchId: text("launch_id").notNull(),
    kind: text("kind").notNull(), // 'vid' | 'info'
    priority: integer("priority"),
    source: text("source"),
    publisher: text("publisher"),
    title: text("title"),
    description: text("description"),
    url: text("url").notNull(),
    featureImage: text("feature_image"),
    typeName: text("type_name"),
    startTime: text("start_time"),
  },
  (t) => [
    index("launch_media_launch_idx").on(t.launchId),
    uniqueIndex("launch_media_unique").on(t.launchId, t.kind, t.url),
  ],
);

// Crew-Zuordnung Start <-> Astronaut
export const launchCrew = sqliteTable(
  "launch_crew",
  {
    launchId: text("launch_id").notNull(),
    astronautId: integer("astronaut_id").notNull(),
    role: text("role"),
  },
  (t) => [primaryKey({ columns: [t.launchId, t.astronautId] })],
);

// News-Artikel (Spaceflight News API v4)
export const newsArticles = sqliteTable(
  "news_articles",
  {
    id: integer("id").primaryKey(), // SNAPI-ID
    title: text("title").notNull(),
    url: text("url").notNull(),
    imageUrl: text("image_url"),
    newsSite: text("news_site"),
    summary: text("summary"),
    publishedAt: text("published_at"),
    updatedAt: text("updated_at"),
    featured: integer("featured").default(0),
  },
  (t) => [index("news_published_idx").on(t.publishedAt)],
);

// Verknüpfung Artikel <-> Start (SNAPI liefert LL2-Launch-IDs)
export const articleLaunches = sqliteTable(
  "article_launches",
  {
    articleId: integer("article_id").notNull(),
    launchId: text("launch_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.articleId, t.launchId] }),
    index("article_launches_launch_idx").on(t.launchId),
  ],
);

// Gecachte YouTube-Suchergebnisse je Entität (Start oder Rakete)
export const youtubeVideos = sqliteTable(
  "youtube_videos",
  {
    videoId: text("video_id").notNull(),
    entityType: text("entity_type").notNull(), // 'launch' | 'rocket'
    entityId: text("entity_id").notNull(),
    category: text("category").notNull().default("recent"), // 'recent' | 'explainer'
    lang: text("lang").notNull().default("en"), // Sprach-Bucket der Suche
    title: text("title"),
    channelTitle: text("channel_title"),
    thumbnailUrl: text("thumbnail_url"),
    publishedAt: text("published_at"),
    fetchedAt: text("fetched_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.videoId, t.entityType, t.entityId] }),
    index("yt_entity_idx").on(t.entityType, t.entityId),
  ],
);

// Artikel aus konfigurierbaren RSS-Feeds (v.a. deutsche Raumfahrt-News)
export const feedArticles = sqliteTable(
  "feed_articles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    guid: text("guid").notNull(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    summary: text("summary"),
    imageUrl: text("image_url"),
    site: text("site"),
    lang: text("lang").notNull().default("de"),
    publishedAt: text("published_at"),
    fetchedAt: text("fetched_at").notNull(),
  },
  (t) => [
    uniqueIndex("feed_articles_guid").on(t.guid),
    index("feed_articles_published_idx").on(t.publishedAt),
  ],
);

// Raumfahrt-Objekte: Satelliten, Teleskope, Stationen, Sonden.
// Stammdaten kuratiert (src/data/space-objects.ts), Bahndaten täglich von CelesTrak.
export const spaceObjects = sqliteTable("space_objects", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // telescope | station | probe | satellite | constellation
  noradId: integer("norad_id"),
  cospar: text("cospar"),
  launchDate: text("launch_date"),
  agencyName: text("agency_name"),
  status: text("status"), // active | retired
  orbitDe: text("orbit_de"),
  orbitEn: text("orbit_en"),
  descriptionDe: text("description_de"),
  descriptionEn: text("description_en"),
  wikiDe: text("wiki_de"),
  wikiEn: text("wiki_en"),
  // Live-Bahndaten (CelesTrak GP)
  inclination: real("inclination"),
  periodMinutes: real("period_minutes"),
  apogeeKm: real("apogee_km"),
  perigeeKm: real("perigee_km"),
  orbitEpoch: text("orbit_epoch"),
  orbitUpdatedAt: text("orbit_updated_at"),
});

// Terminverschiebungen: jede erkannte net-Änderung eines Starts
// (Basis für die Verschiebungs-Historie und E-Mail-Alarme)
export const netChanges = sqliteTable(
  "net_changes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    launchId: text("launch_id").notNull(),
    oldNet: text("old_net"),
    newNet: text("new_net"),
    detectedAt: text("detected_at").notNull(),
  },
  (t) => [index("net_changes_launch_idx").on(t.launchId)],
);

// E-Mail-Abonnenten (Double-Opt-in; prefs als JSON:
// {providers: number[]|null, crewedOnly, remind24h, remind1h, delayAlerts})
export const subscribers = sqliteTable(
  "subscribers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull(),
    token: text("token").notNull(),
    locale: text("locale").notNull().default("de"),
    timezone: text("timezone").notNull().default("Europe/Berlin"),
    prefs: text("prefs").notNull().default("{}"),
    confirmedAt: text("confirmed_at"),
    createdAt: text("created_at").notNull(),
  },
  (t) => [uniqueIndex("subscribers_email").on(t.email), uniqueIndex("subscribers_token").on(t.token)],
);

// Dedup versendeter Benachrichtigungen (nie doppelt mailen)
export const sentNotifications = sqliteTable(
  "sent_notifications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    subscriberId: integer("subscriber_id").notNull(),
    launchId: text("launch_id").notNull(),
    type: text("type").notNull(), // 'remind24' | 'remind1' | 'delay:<neue net>'
    sentAt: text("sent_at").notNull(),
  },
  (t) => [uniqueIndex("sent_unique").on(t.subscriberId, t.launchId, t.type)],
);

// Sync-Cursor & Zähler (z.B. letzter LL2-Sync, YouTube-Tagesbudget)
export const syncState = sqliteTable("sync_state", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

// Protokoll aller Sync-Läufe
export const syncLog = sqliteTable("sync_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  source: text("source").notNull(),
  startedAt: text("started_at").notNull(),
  finishedAt: text("finished_at"),
  ok: integer("ok"),
  message: text("message"),
  items: integer("items"),
  requests: integer("requests"),
});
