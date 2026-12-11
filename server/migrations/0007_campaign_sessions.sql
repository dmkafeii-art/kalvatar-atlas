CREATE TABLE `campaign_sessions` (
	`campaign_id` text NOT NULL,
	`number` integer NOT NULL,
	`draft` text NOT NULL,
	`published` text,
	`revealed` text DEFAULT '[]' NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	PRIMARY KEY(`campaign_id`, `number`),
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE no action
);
