CREATE TABLE `agencies` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`abbrev` text,
	`type` text,
	`country_code` text,
	`description` text,
	`logo_url` text,
	`image_url` text,
	`info_url` text,
	`wiki_url` text
);
--> statement-breakpoint
CREATE TABLE `article_launches` (
	`article_id` integer NOT NULL,
	`launch_id` text NOT NULL,
	PRIMARY KEY(`article_id`, `launch_id`)
);
--> statement-breakpoint
CREATE INDEX `article_launches_launch_idx` ON `article_launches` (`launch_id`);--> statement-breakpoint
CREATE TABLE `astronauts` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`status` text,
	`agency_name` text,
	`nationality` text,
	`date_of_birth` text,
	`bio` text,
	`profile_image_url` text,
	`wiki_url` text,
	`in_space` integer,
	`flights_count` integer
);
--> statement-breakpoint
CREATE TABLE `launch_crew` (
	`launch_id` text NOT NULL,
	`astronaut_id` integer NOT NULL,
	`role` text,
	PRIMARY KEY(`launch_id`, `astronaut_id`)
);
--> statement-breakpoint
CREATE TABLE `launch_media` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`launch_id` text NOT NULL,
	`kind` text NOT NULL,
	`priority` integer,
	`source` text,
	`publisher` text,
	`title` text,
	`description` text,
	`url` text NOT NULL,
	`feature_image` text,
	`type_name` text,
	`start_time` text
);
--> statement-breakpoint
CREATE INDEX `launch_media_launch_idx` ON `launch_media` (`launch_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `launch_media_unique` ON `launch_media` (`launch_id`,`kind`,`url`);--> statement-breakpoint
CREATE TABLE `launches` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text,
	`name` text NOT NULL,
	`status_id` integer,
	`status_name` text,
	`status_abbrev` text,
	`status_description` text,
	`net` text,
	`window_start` text,
	`window_end` text,
	`image_url` text,
	`provider_id` integer,
	`provider_name` text,
	`provider_type` text,
	`rocket_config_id` integer,
	`pad_id` integer,
	`mission_id` integer,
	`mission_name` text,
	`mission_description` text,
	`mission_type` text,
	`orbit_name` text,
	`orbit_abbrev` text,
	`webcast_live` integer DEFAULT 0,
	`last_updated` text
);
--> statement-breakpoint
CREATE INDEX `launches_net_idx` ON `launches` (`net`);--> statement-breakpoint
CREATE INDEX `launches_slug_idx` ON `launches` (`slug`);--> statement-breakpoint
CREATE INDEX `launches_rocket_idx` ON `launches` (`rocket_config_id`);--> statement-breakpoint
CREATE INDEX `launches_mission_idx` ON `launches` (`mission_id`);--> statement-breakpoint
CREATE INDEX `launches_provider_idx` ON `launches` (`provider_id`);--> statement-breakpoint
CREATE TABLE `news_articles` (
	`id` integer PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`url` text NOT NULL,
	`image_url` text,
	`news_site` text,
	`summary` text,
	`published_at` text,
	`updated_at` text,
	`featured` integer DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX `news_published_idx` ON `news_articles` (`published_at`);--> statement-breakpoint
CREATE TABLE `pads` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text,
	`location_name` text,
	`country_code` text,
	`latitude` real,
	`longitude` real,
	`map_url` text,
	`map_image` text,
	`total_launch_count` integer
);
--> statement-breakpoint
CREATE TABLE `rocket_configs` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`full_name` text,
	`family` text,
	`variant` text,
	`description` text,
	`manufacturer_name` text,
	`image_url` text,
	`info_url` text,
	`wiki_url` text,
	`length` real,
	`diameter` real,
	`maiden_flight` text,
	`leo_capacity` real,
	`gto_capacity` real,
	`launch_count` integer,
	`successful_launches` integer,
	`failed_launches` integer
);
--> statement-breakpoint
CREATE TABLE `sync_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source` text NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text,
	`ok` integer,
	`message` text,
	`items` integer,
	`requests` integer
);
--> statement-breakpoint
CREATE TABLE `sync_state` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `youtube_videos` (
	`video_id` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`title` text,
	`channel_title` text,
	`thumbnail_url` text,
	`published_at` text,
	`fetched_at` text NOT NULL,
	PRIMARY KEY(`video_id`, `entity_type`, `entity_id`)
);
--> statement-breakpoint
CREATE INDEX `yt_entity_idx` ON `youtube_videos` (`entity_type`,`entity_id`);