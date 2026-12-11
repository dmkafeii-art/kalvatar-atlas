CREATE TABLE `personal_character_files` (
	`id` text PRIMARY KEY NOT NULL,
	`character_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`object_key` text NOT NULL,
	`name` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`character_id`) REFERENCES `personal_characters`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `personal_character_files_parent` ON `personal_character_files` (`character_id`);--> statement-breakpoint
CREATE TABLE `personal_character_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`character_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`version` integer NOT NULL,
	`snapshot` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`character_id`) REFERENCES `personal_characters`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `personal_character_revision_version` ON `personal_character_revisions` (`character_id`,`version`);--> statement-breakpoint
CREATE TABLE `personal_characters` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`sheet` text NOT NULL,
	`portrait_id` text,
	`archived` integer DEFAULT 0 NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `personal_characters_owner` ON `personal_characters` (`owner_id`,`archived`);--> statement-breakpoint
ALTER TABLE `characters` ADD `source_personal_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `characters_personal_source` ON `characters` (`campaign_id`,`owner_id`,`source_personal_id`);