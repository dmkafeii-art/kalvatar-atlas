import { factions, standingRanks } from '../../faction-standing-data.mjs';

const pageSize = 30;

export function createCampaignStanding({ one, all, dm, fail, json, readBody, str, num, now }) {
  const subject = 'campaign_id=? AND character_id IS ?';
  const selected = 'id, character_id, faction_id, previous_level, level, reason, created_at';

  async function route(request, member, characterId) {
    const campaignId = member.campaign_id;
    const args = [campaignId, characterId];
    if (characterId && !await one('SELECT id FROM characters WHERE id=? AND campaign_id=?', [characterId, campaignId])) {
      fail(404, 'character_not_found');
    }

    if (request.method === 'GET') {
      const cursor = new URL(request.url).searchParams.get('before');
      const before = cursor === null ? Number.MAX_SAFE_INTEGER : num(Number(cursor), 1, Number.MAX_SAFE_INTEGER);
      const [current, events] = await Promise.all([
        all(`SELECT id, faction_id, level FROM campaign_standing WHERE id IN (
          SELECT max(id) FROM campaign_standing WHERE ${subject} GROUP BY faction_id)`, args),
        all(`SELECT ${selected} FROM campaign_standing WHERE ${subject} AND id<?
          ORDER BY id DESC LIMIT ?`, [...args, before, pageSize + 1]),
      ]);
      return json({current, events: events.slice(0, pageSize), next_before: events.length > pageSize ? events[pageSize - 1].id : null});
    }
    if (request.method !== 'POST') fail(405, 'method_not_allowed');

    dm(member);
    const { faction_id: faction, level, reason, expected_id: expected } = await readBody(request);
    if (!factions.includes(faction)) fail(400, 'invalid_fields');
    const next = num(level, -3, standingRanks(faction, characterId === null, 'en').length);
    const comment = str(reason, 500, true);
    const expectedId = num(expected, 0, Number.MAX_SAFE_INTEGER);
    const current = await one(`SELECT id, level FROM campaign_standing WHERE ${subject} AND faction_id=?
      ORDER BY id DESC LIMIT 1`, [...args, faction]);
    if ((current?.id ?? 0) !== expectedId) fail(409, 'standing_conflict');
    const previous = current?.level ?? 0;
    if (previous === next) fail(400, 'standing_unchanged');

    const row = await one(`INSERT INTO campaign_standing
      (campaign_id, character_id, faction_id, previous_level, level, reason, author_id, created_at)
      SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM campaigns WHERE id=? AND archived=0)
      AND (? IS NULL OR EXISTS (SELECT 1 FROM characters WHERE id=? AND campaign_id=? AND archived=0))
      AND COALESCE((SELECT max(id) FROM campaign_standing WHERE ${subject} AND faction_id=?),0)=?
      RETURNING ${selected}`, [
      ...args, faction, previous, next, comment, member.user_id, now(),
      campaignId, characterId, characterId, campaignId, ...args, faction, expectedId,
    ]);
    if (!row) fail(409, 'standing_conflict');
    return json({event: row}, 201);
  }

  function snapshot(campaignId) {
    return all(`SELECT ${selected} FROM campaign_standing WHERE campaign_id=? ORDER BY id`, [campaignId]);
  }

  return {route, snapshot};
}
