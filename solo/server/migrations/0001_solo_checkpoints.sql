-- Real checkpoints for the "checkpoint" defeat mode. The last safe snapshot of a save (taken at creation,
-- on arriving by passage, on resting at an inn and on finishing a quest) is written in the same statement
-- that commits the turn. On defeat, the player returns to it.
ALTER TABLE `solo_saves` ADD COLUMN `checkpoint_state` text;
ALTER TABLE `solo_saves` ADD COLUMN `checkpoint_version` integer;
ALTER TABLE `solo_saves` ADD COLUMN `checkpoint_reason` text;
ALTER TABLE `solo_saves` ADD COLUMN `checkpoint_at` text;
