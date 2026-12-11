-- Who can read a campaign's adventure and journal: 'public' (anyone) or 'table' (members only).
-- Existing campaigns keep today's behaviour (public); new campaigns start as 'table'.
ALTER TABLE campaigns ADD COLUMN readers text NOT NULL DEFAULT 'public' CHECK (readers IN ('public','table'));
-- The DM's private list of words that must not reach the players. Publishing text that contains one asks first.
ALTER TABLE campaigns ADD COLUMN spoiler_words text NOT NULL DEFAULT '[]';
-- Draft-only keys: one campaign each, revocable, stored as a SHA-256 hash. The key acts as its own user.
CREATE TABLE campaign_keys (
  id text PRIMARY KEY NOT NULL,
  campaign_id text NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id),
  label text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  created_by text NOT NULL REFERENCES users(id),
  created_at text NOT NULL,
  last_used_at text,
  revoked_at text
);
CREATE INDEX campaign_keys_campaign ON campaign_keys(campaign_id);
