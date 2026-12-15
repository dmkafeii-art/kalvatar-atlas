-- Kalvatar: Tales of the Isles (solo RPG), its own D1 database. Never apply to the Campaigns database.
-- The first four tables have the shape server/google-auth.mjs expects, so the solo Worker reuses the same
-- reviewed Google sign-in code against this separate database. Campaign tables do not exist here.

CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);

CREATE TABLE `atlas_google_links` (
	`google_user_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	FOREIGN KEY (`google_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "atlas_google_links_distinct" CHECK("atlas_google_links"."google_user_id" != "atlas_google_links"."user_id")
);
CREATE UNIQUE INDEX `atlas_google_links_user` ON `atlas_google_links` (`user_id`);

CREATE TABLE `atlas_oauth_attempts` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`verifier` text NOT NULL,
	`nonce` text NOT NULL,
	`return_to` text NOT NULL,
	`expires_at` integer NOT NULL
);
CREATE INDEX `atlas_oauth_attempts_expiry` ON `atlas_oauth_attempts` (`expires_at`);

CREATE TABLE `atlas_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`google_user_id` text NOT NULL,
	`user_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`google_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
CREATE INDEX `atlas_sessions_expiry` ON `atlas_sessions` (`expires_at`);

-- Private alpha: only invited, signed-in emails may play. Revoking keeps the row.
CREATE TABLE `solo_invites` (
	`email` text PRIMARY KEY NOT NULL COLLATE NOCASE,
	`note` text,
	`invited_at` text NOT NULL,
	`revoked_at` text
);

-- Owner switches. ai_enabled must be '1' (and the Worker configured for live mode) before any paid call.
CREATE TABLE `solo_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
INSERT INTO `solo_settings` (`key`, `value`) VALUES ('ai_enabled', '0');

-- One row per playthrough. `state` is what the player may see; `secret` (dice seed, hidden scene truths)
-- never leaves the server. `version` increases by one per committed turn; the lease stops two requests
-- from spending on the same turn at once.
CREATE TABLE `solo_saves` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`create_request_id` text NOT NULL,
	`title` text NOT NULL,
	`start_id` text NOT NULL,
	`schema_version` integer NOT NULL,
	`world_version` text NOT NULL,
	`rules_version` integer NOT NULL,
	`status` text NOT NULL CHECK (`status` IN ('active', 'defeated', 'ended')),
	`version` integer NOT NULL CHECK (`version` >= 1),
	`state` text NOT NULL,
	`secret` text NOT NULL,
	`lease_token` text,
	`lease_until` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
CREATE UNIQUE INDEX `solo_saves_request` ON `solo_saves` (`owner_id`, `create_request_id`);
CREATE INDEX `solo_saves_owner` ON `solo_saves` (`owner_id`, `updated_at`);

-- Committed turns. (save_id, turn_id) makes a retried request replay the stored answer; (save_id, base_version)
-- makes two different turns from the same version impossible.
CREATE TABLE `solo_turns` (
	`save_id` text NOT NULL,
	`turn_id` text NOT NULL,
	`base_version` integer NOT NULL,
	`request_hash` text NOT NULL,
	`response` text NOT NULL,
	`record` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY (`save_id`, `turn_id`),
	FOREIGN KEY (`save_id`) REFERENCES `solo_saves`(`id`) ON UPDATE no action ON DELETE cascade
);
CREATE UNIQUE INDEX `solo_turns_version` ON `solo_turns` (`save_id`, `base_version`);

-- Budget ceilings by scope (global:YYYY-MM, user:<id>:YYYY-MM-DD, user:<id>:YYYY-MM), in micro-dollars.
CREATE TABLE `solo_budget` (
	`scope` text PRIMARY KEY NOT NULL,
	`held` integer NOT NULL DEFAULT 0 CHECK (`held` >= 0),
	`spent` integer NOT NULL DEFAULT 0 CHECK (`spent` >= 0)
);

CREATE TABLE `solo_reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`save_id` text NOT NULL,
	`turn_id` text NOT NULL,
	`scopes` text NOT NULL,
	`amount` integer NOT NULL CHECK (`amount` > 0),
	`actual` integer,
	`status` text NOT NULL CHECK (`status` IN ('held', 'settled', 'expired')),
	`created_at` integer NOT NULL,
	`settled_at` integer
);
CREATE INDEX `solo_reservations_held` ON `solo_reservations` (`status`, `created_at`);

-- Telemetry: one row per narrator call (mock calls carry estimated tokens and zero cost). No text is stored.
CREATE TABLE `solo_usage` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`user_id` text NOT NULL,
	`save_id` text,
	`turn_id` text,
	`purpose` text NOT NULL,
	`provider` text NOT NULL,
	`model` text NOT NULL,
	`attempts` integer NOT NULL DEFAULT 1,
	`input_tokens` integer NOT NULL,
	`cached_input_tokens` integer NOT NULL,
	`output_tokens` integer NOT NULL,
	`cost_micro` integer NOT NULL,
	`latency_ms` integer NOT NULL,
	`estimated` integer NOT NULL DEFAULT 0,
	`outcome` text NOT NULL,
	`created_at` integer NOT NULL
);
CREATE INDEX `solo_usage_user` ON `solo_usage` (`user_id`, `created_at`);

-- Fixed-window counters for rate limits and daily turn quotas.
CREATE TABLE `solo_rate` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires_at` integer NOT NULL
);
CREATE INDEX `solo_rate_expiry` ON `solo_rate` (`expires_at`);
