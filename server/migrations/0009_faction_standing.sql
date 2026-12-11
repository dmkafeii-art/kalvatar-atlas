CREATE TABLE campaign_standing (
  id integer PRIMARY KEY AUTOINCREMENT,
  campaign_id text NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  character_id text REFERENCES characters(id) ON DELETE CASCADE,
  faction_id text NOT NULL,
  previous_level integer NOT NULL CHECK (previous_level BETWEEN -3 AND 15),
  level integer NOT NULL CHECK (level BETWEEN -3 AND 15),
  reason text NOT NULL,
  author_id text NOT NULL REFERENCES users(id),
  created_at text NOT NULL,
  CHECK (level <> previous_level)
);
CREATE INDEX campaign_standing_subject ON campaign_standing(campaign_id, character_id, id);
CREATE INDEX campaign_standing_faction ON campaign_standing(campaign_id, character_id, faction_id, id);
