// Money agreed for later. An NPC's fee that the player accepts now and pays afterwards used to live only in
// the prose, so nobody ever collected it. The engine keeps the promise: who, how much and until when. Nothing
// is charged here; it is settled when the player pays that person. No model decides an amount.
import { coinSpans, fold, isRefusal, stripSystemTalk } from './continuity.mjs';

export const MAX_DEBTS = 12;
const DAY = 1440;
const isInt = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
const CLOSED = /\b(?:agreed|deal|settled then|it is settled|we have an agreement|acordado|de acuerdo|trato hecho|hecho|quedamos en eso|tenemos un acuerdo)\b/u;
// The player pays, and later: never "I will pay you", never a price due on the spot.
const LATER = /\b(?:payable (?:within|by|when|on|upon|after|in)|you(?:'ll| will| can| may)? (?:pay|owe) me\b[^.!?]{0,60}\b(?:within|later|after|when|once|tomorrow|days?|settlement|sale)|deduct(?:ed)?\b[^.!?]{0,40}\b(?:sale|proceeds|settlement)|(?:pagader[oa]s?|a pagar) (?:dentro de|en|antes de|cuando|al|a los|despues)|me (?:pagas|pagaras|pagara|paga|debes|debe|deberas)\b[^.!?]{0,60}\b(?:dentro de|antes de|luego|despues|cuando|manana|dias?|venta)|se descontar\w*\b[^.!?]{0,40}\bventa)\b/u;
const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };

// { bits, days|null } when this reply closes an agreement for exactly one amount to be paid later, or null.
export function readDeferred(reply) {
  const t = fold(stripSystemTalk(reply).text);
  if (!CLOSED.test(t) || isRefusal(reply)) return null;
  const found = t.split(/[.!?…]+(?=\s|["”»]|$)/u).filter(s => LATER.test(s)).map(s => ({ s, spans: coinSpans(s) })).filter(x => x.spans.length);
  if (found.length !== 1 || found[0].spans.length !== 1) return null;
  const m = found[0].s.match(/\b(\d{1,3}|[a-z]+) (?:days?|dias?)\b/u), days = m ? Number(m[1]) || COUNT[m[1]] || null : null;
  return { bits: found[0].spans[0].bits, days: isInt(days, 1, 400) ? days : null };
}
export function addDebt(state, npc, { bits, days }, turn) {
  const list = state.debts || [];
  if (list.length >= MAX_DEBTS || list.some(d => d.npc === npc.id && d.bits === bits)) return null;
  const debt = { id: 'debt-' + turn, npc: npc.id, name: { ...npc.name }, bits, turn, dueAt: days ? state.time.elapsedMinutes + days * DAY : null };
  state.debts = [...list, debt];
  return debt;
}
// Coins handed to somebody count first against what they are owed, oldest first.
export function payDebts(state, npc, bits) {
  for (const d of state.debts || []) if (d.npc === npc && bits > 0) { const part = Math.min(bits, d.bits); d.bits -= part; bits -= part; }
  state.debts = (state.debts || []).filter(d => d.bits > 0);
  if (!state.debts.length) delete state.debts;
}
export function validateDebts(state, LIMITS, fail) {
  if (state.debts == null) return;
  if (!Array.isArray(state.debts) || state.debts.length > MAX_DEBTS) fail('debts');
  for (const d of state.debts) if (!d || typeof d.id !== 'string' || typeof d.npc !== 'string' || !['en', 'es'].every(l => typeof d.name?.[l] === 'string' && d.name[l].length <= 120) || !isInt(d.bits, 1, LIMITS.bits) || !isInt(d.turn, 0, 1e7) || d.dueAt != null && !isInt(d.dueAt, 0, LIMITS.elapsedMinutes + 400 * DAY)) fail('debt');
}
