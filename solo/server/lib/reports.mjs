// "Something went wrong here": a player sends one committed turn, with a note, to whoever runs the game. Kept in
// the private settings table under its own prefix, like the discoveries: no migration. A report holds only that
// turn and how the engine read it, never the account, the rest of the save or another player's data, and it goes
// when the save is deleted. Nothing here touches the story, the clock or the AI budget.
import { sha256Hex } from './rng.mjs';

const PREFIX = 'atlas.report:', END = PREFIX + '~';
export const REPORT_LIMITS = Object.freeze({ note: 500, perPlayer: 40, total: 1000, page: 50 });
const cut = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim().slice(0, n) : '';
const parse = r => { try { return JSON.parse(r.value); } catch { return null; } };
const player = id => sha256Hex('solo-report|' + id).then(h => h.slice(0, 12));

export function reportOf({ stored, record, note, by, saveId, now }) {
  const t = stored.turn || {}, j = stored.journal || {}, r = record || {};
  return {
    status: 'open', at: now, by, saveId, turn: t.turn, language: t.language, note: cut(note, REPORT_LIMITS.note),
    where: j.start ? { place: j.start.place, site: j.start.site } : null, clock: t.clock?.label || null,
    input: { type: j.input?.type || 'free', text: cut(j.input?.text ?? j.input?.label ?? j.input?.choiceId, 500) },
    reply: cut(t.narration, 2600), speaker: t.speaker?.name || null,
    engine: { action: t.action?.id || null, kind: t.action?.kind || null, source: r.interpretation?.source || null, narrator: cut(r.narrator, 80), bits: t.delta?.bits || 0, minutes: t.delta?.minutes || 0,
      rejected: (r.rejected || []).slice(0, 6).map(x => cut(x?.why, 160)), review: (r.review || []).slice(0, 6).map(x => cut(x?.code, 40)) },
  };
}
// One report per turn and save: sending it again replaces the note.
export async function saveReport(db, userId, saveId, row, note, now) {
  const by = await player(userId), id = (await sha256Hex(saveId + '|' + row.turn_id)).slice(0, 32), key = PREFIX + id;
  const value = JSON.stringify({ id, ...reportOf({ stored: JSON.parse(row.response), record: parseRecord(row.record), note, by, saveId, now }) });
  const res = await db.prepare(`INSERT INTO solo_settings (key, value) SELECT ?, ? WHERE EXISTS (SELECT 1 FROM solo_settings WHERE key = ?)
      OR ((SELECT count(*) FROM solo_settings WHERE key >= ? AND key < ?) < ? AND (SELECT count(*) FROM solo_settings WHERE key >= ? AND key < ? AND json_extract(value, '$.by') = ? AND json_extract(value, '$.status') = 'open') < ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(key, value, key, PREFIX, END, REPORT_LIMITS.total, PREFIX, END, by, REPORT_LIMITS.perPlayer).run();
  return res.meta.changes ? id : null;
}
// The stored record is cut at a fixed length, so an unusually long one may not parse; the turn itself still does.
function parseRecord(text) { try { return JSON.parse(text); } catch { return null; } }
export async function listReports(db, status, offset = 0) {
  const rows = await db.prepare(`SELECT value FROM solo_settings WHERE key >= ? AND key < ? AND json_extract(value, '$.status') = ? ORDER BY json_extract(value, '$.at') DESC, key LIMIT ? OFFSET ?`).bind(PREFIX, END, status, REPORT_LIMITS.page, offset).all();
  return (rows.results || []).map(parse).filter(Boolean);
}
export async function resolveReport(db, id, status) {
  const res = await db.prepare(`UPDATE solo_settings SET value = json_set(value, '$.status', ?) WHERE key = ?`).bind(status, PREFIX + id).run();
  return res.meta.changes === 1;
}
export const dropReports = (db, saveId, ownerId) => db.prepare(`DELETE FROM solo_settings WHERE key >= ? AND key < ? AND json_extract(value, '$.saveId') = (SELECT id FROM solo_saves WHERE id = ? AND owner_id = ?)`).bind(PREFIX, END, saveId, ownerId);
