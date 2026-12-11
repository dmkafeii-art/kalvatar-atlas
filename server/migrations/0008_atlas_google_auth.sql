CREATE TABLE `atlas_google_links` (
	`google_user_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	FOREIGN KEY (`google_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "atlas_google_links_distinct" CHECK("atlas_google_links"."google_user_id" != "atlas_google_links"."user_id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `atlas_google_links_user` ON `atlas_google_links` (`user_id`);--> statement-breakpoint
CREATE TABLE `atlas_oauth_attempts` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`verifier` text NOT NULL,
	`nonce` text NOT NULL,
	`return_to` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `atlas_oauth_attempts_expiry` ON `atlas_oauth_attempts` (`expires_at`);--> statement-breakpoint
CREATE TABLE `atlas_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`google_user_id` text NOT NULL,
	`user_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`google_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `atlas_sessions_expiry` ON `atlas_sessions` (`expires_at`);