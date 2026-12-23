// The Adventurers tables of the Atlas, for the narrator: now and then the engine rolls one row of the region and
// offers it as background, when the player arrives, wanders, travels, waits or asks what is going on. Never in a
// private scene, a talk between two people, a payment, a dice check or a lead being followed. The narrator may leave it out.
import { fold } from './continuity.mjs';

export const ROLL = Object.freeze({ every: 8, remember: 40 });
const WANDER = /\b(?:pase[aeo]\p{L}*|camin\p{L}*|recorr\p{L}*|explor\p{L}*|vag(?:o|amos|ar)|deambul\p{L}*|damos una vuelta|doy una vuelta|dar una vuelta|walk\p{L}*|stroll\p{L}*|wander\p{L}*|explor\p{L}*|look around|miro alrededor|miramos alrededor)(?![\p{L}])/u;
const SETTLE = /\b(?:me siento|nos sentamos|tomamos asiento|buscamos (?:una )?mesa|a (?:una|la) mesa|bajamos al? (?:salon|comedor|sala)|i sit|we sit|sit down|take a (?:seat|table)|find a table)\b/u;
const NEWS = /\b(?:que (?:hay de nuevo|se cuenta|se dice|esta pasando|pasa por aqui|novedades)|alguna noticia|noticias|rumores|novedades|what(?:'s| is) (?:new|going on|happening)|any news|the news|rumou?rs|gossip)\b/u;
// Why this turn deserves a roll, or null.
export function rollReason({ text = '', selected = null, moved = false, inn = false }) {
  if (selected?.kind === 'travel') return 'travel';
  if (moved) return 'arrive';
  const f = fold(String(text).replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' '));
  if (NEWS.test(fold(text))) return 'news';
  if (WANDER.test(f)) return 'wander';
  if (inn && SETTLE.test(f)) return 'wander';
  if (selected?.kind === 'wait') return 'idle';
  return null;
}
const SETS = { travel: ['sea', 'travel', 'roads'], arrive: ['notices', 'hooks', 'travel'], wander: ['hooks', 'notices', 'travel'], news: ['hooks', 'notices', 'contracts'], idle: ['notices', 'contracts', 'hooks'] };
// Same save, same turn, same row: a retry tells the same story.
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };

export function rollTable(world, state, { reason, turn, inn = false }) {
  const past = state.history.tableRolls;
  if (!reason || past && turn - past.turn < ROLL.every) return null;
  const { placeId } = state.location, region = world.regionOf(placeId), used = new Set(past?.used || []);
  // Under a roof, the room itself: who is in it, what is being played, the rule chalked on the wall.
  const rows = (inn && reason !== 'travel' && reason !== 'arrive' ? [...(reason === 'news' ? ['hooks'] : []), 'inn'] : SETS[reason]).flatMap(set => [...world.tableRows(region, set), ...(set === 'sea' ? world.tableRows('the-sea', set) : [])]).filter(r => !used.has(r.id));
  if (!rows.length) return null;
  // What is about this very town comes up more often than the rest of the region.
  const near = rows.filter(r => r.entry === placeId), seed = hash([state.character?.name, placeId, turn].join('|'));
  const pool = near.length && seed % 2 ? near : rows, row = pool[(seed >>> 1) % pool.length];
  return { row, mark: { turn, used: [...used, row.id].slice(-ROLL.remember) } };
}
export const rollNote = (row, lang) => ({ text: row.text[lang] || row.text.en, source: row.kind === 'procedural' ? 'suggestion, not canon' : 'Atlas',
  use: 'Rolled from the Atlas tables. If it suits the moment, let one passing detail show it: a notice, a passer-by, talk at the next table. One sentence, as something seen or heard, not proven. Do not resolve it, make it a task or let it take over the scene; leave it out if it breaks the mood.' });
export function validateRolls(state, fail) {
  const t = state.history?.tableRolls;
  if (t != null && (!Number.isSafeInteger(t.turn) || t.turn < 1 || t.turn > state.history.turns || !Array.isArray(t.used) || t.used.length > ROLL.remember || t.used.some(x => typeof x !== 'string' || x.length > 160))) fail('table rolls');
}
