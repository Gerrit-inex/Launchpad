CREATE TABLE `net_changes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`launch_id` text NOT NULL,
	`old_net` text,
	`new_net` text,
	`detected_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `net_changes_launch_idx` ON `net_changes` (`launch_id`);--> statement-breakpoint
CREATE TABLE `sent_notifications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`subscriber_id` integer NOT NULL,
	`launch_id` text NOT NULL,
	`type` text NOT NULL,
	`sent_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sent_unique` ON `sent_notifications` (`subscriber_id`,`launch_id`,`type`);--> statement-breakpoint
CREATE TABLE `subscribers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`token` text NOT NULL,
	`locale` text DEFAULT 'de' NOT NULL,
	`timezone` text DEFAULT 'Europe/Berlin' NOT NULL,
	`prefs` text DEFAULT '{}' NOT NULL,
	`confirmed_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `subscribers_email` ON `subscribers` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `subscribers_token` ON `subscribers` (`token`);