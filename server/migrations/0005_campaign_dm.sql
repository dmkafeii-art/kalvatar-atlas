CREATE TABLE `campaign_dm` (
	`slot` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`assigned_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "campaign_dm_single_slot" CHECK("campaign_dm"."slot" = 1)
);
