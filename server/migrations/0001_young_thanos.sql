CREATE TABLE `campaign_music` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`author_id` text NOT NULL,
	`title` text NOT NULL,
	`url` text NOT NULL,
	`provider` text NOT NULL,
	`scene` text DEFAULT '' NOT NULL,
	`featured` integer DEFAULT 0 NOT NULL,
	`archived` integer DEFAULT 0 NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `campaign_music_table` ON `campaign_music` (`campaign_id`,`archived`,`featured`);