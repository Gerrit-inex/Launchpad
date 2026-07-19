CREATE TABLE `feed_articles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`guid` text NOT NULL,
	`title` text NOT NULL,
	`url` text NOT NULL,
	`summary` text,
	`image_url` text,
	`site` text,
	`lang` text DEFAULT 'de' NOT NULL,
	`published_at` text,
	`fetched_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `feed_articles_guid` ON `feed_articles` (`guid`);--> statement-breakpoint
CREATE INDEX `feed_articles_published_idx` ON `feed_articles` (`published_at`);--> statement-breakpoint
ALTER TABLE `youtube_videos` ADD `category` text DEFAULT 'recent' NOT NULL;--> statement-breakpoint
ALTER TABLE `youtube_videos` ADD `lang` text DEFAULT 'en' NOT NULL;