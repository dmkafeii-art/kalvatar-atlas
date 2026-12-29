// Money left with a keeper for what is to come. "Te lo anoto aquí, a tu nombre: 82 Olas a tu favor" used to live only in
// the prose: the GM would honour it in words while the table charged the purse again. Now it is a real account: who holds
// it, how much is left, and it pays before the purse does, by itself, whenever something is bought from that person.
//
// It is opened by the player leaving coins on account; by the keeper saying aloud what stands in the player's favour, when
// that much was really paid to the house just before; or by the player stating it in an aside, as with the purse itself.
// No model decides an amount.
import { coinAmounts, coinSpans, fold } from './continuity.mjs';

export const MAX_TABS = 12, PAID_LATELY = 6;
const int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b, B = '(?<!\\p{L})', E = '(?!\\p{L})';
const re = s => new RegExp(B + '(?:' + s + ')' + E, 'u');
// "a mi favor", "crédito", "cuenta abierta": not "darle crédito a alguien", "casi todo el crédito es tuyo".
const CREDIT = re("(?:mi |de mi |un |el |ese |este |tu |su )?credito|a (?:mi|tu|su|nuestro) favor|(?:mi|la|una|nuestra) cuenta (?:abierta |aqui |en la posada |con)|saldo|on (?:my|our|the|your) tab|(?:my|our|your|a|the|open) (?:tab|credit)|in (?:my|your|our) favou?r|credit (?:with|here|at)|(?:dinero|plata|olas|mareas|anclas) (?:guardad[oa]s?|adelantad[oa]s?|a cuenta)|paid ahead");
const DEPOSIT = re("a cuenta|por adelantado|de adelanto|como adelanto|a mi favor|abr(?:e|a|eme|ame|o|ir) (?:me )?una cuenta|en mi cuenta|para (?:las |mis |nuestras )?(?:futuras|proximas|siguientes) (?:comidas|cenas|noches|compras)|on account|in advance|open (?:me )?a tab|on (?:my|our) tab|toward(?:s)? (?:my|our) (?:tab|next meals)|for (?:future|later|our next) (?:meals|nights|dinners)");
const GIVES = re("dejo|dejamos|pago|pagamos|doy|damos|entrego|entregamos|pongo|ponemos|adelanto|deposito|i (?:leave|pay|give|put|hand|deposit)|we (?:leave|pay|give|put|hand)|le (?:dejo|doy|pago)|te (?:dejo|doy|pago)");
const NOT = re("no|not|never|nunca|si|if|manana|tomorrow|podria|could|quizas?|maybe|cuando|when|i['’]ll|voy a|debo|owe|i am going to");
export const tabWith = (state, id) => (state.tabs || []).find(t => t.npc === id) || null;

// "Le dejo 1 Ancla a cuenta para las próximas comidas"
export function readDeposit(text) {
  const t = fold(text).replace(/["“”«»*]/gu, ' '); if (/[?¿]/u.test(t) || NOT.test(t) || !DEPOSIT.test(t) || !GIVES.test(t)) return null;
  const a = coinAmounts(text); return a.length === 1 && a[0] > 0 ? a[0] : null;
}
// The keeper's own words: "te quedan 82 Olas a favor", "that leaves 82 Bits of credit".
export function keeperBalance(line) {
  const t = fold(line); if (/[?¿]/u.test(t)) return null;
  for (const s of t.split(/(?<=[.!…;])\s+/u)) {
    if (!re("a (?:tu|su|vuestro) favor|a favor|de credito|de saldo|in your favou?r|of credit|in credit|on your tab").test(s) || re("si|if|debes|debe|owe|faltan?").test(s)) continue;
    const spans = coinSpans(s); if (spans.length === 1) return spans[0].bits;
  }
  return null;
}
// An aside about it. set: how much stands with whom. cover: what was charged here goes to it. ask: neither can be done yet.
export function readTabNote(text) {
  const t = fold(text); if (/[?¿]/u.test(t)) return null;
  const credit = CREDIT.test(t), paid = re("ya (?:\\p{L}+ ){0,5}(?:esta|estaba|estan|estaban|quedo|quedaron|habia|la|lo|las|los|me|se)? ?(?:\\p{L}+ ){0,3}(?:pag[oa]s?|pagad[oa]s?|pague|pagamos|cubiert[oa]s?|cobrad[oa]s?|cobraron|cobraste)|already (?:\\p{L}+ ){0,3}(?:paid|covered|charged)").test(t);
  const from = re("(?:descuent\\p{L}*|cobr\\p{L}*|sac\\p{L}*|quit\\p{L}*|pag\\p{L}*|va|van|carg\\p{L}*|pon\\p{L}*|anot\\p{L}*|usa\\p{L}*|take|charge|put|use|pay|goes|deduct)").test(t);
  if (!credit) return null;
  const has = re("tengo|tenia|tenemos|hay|quedan?|quedaban|me (?:debe|guarda|queda|quedan)|son|i have|we have|there (?:is|are)|holds|left").test(t), spans = coinSpans(t);
  const set = has && spans.length === 1 && spans[0].bits > 0 ? spans[0].bits : null, cover = paid || from;
  return set || cover ? { set, cover } : null;
}
export function setTab(state, npc, bits, turn, limits) {
  const list = (state.tabs || []).filter(t => t.npc !== npc.id);
  if (bits > 0) { if (list.length >= MAX_TABS || bits > limits.bits) return false; list.push({ npc: npc.id, name: { en: npc.name.en, es: npc.name.es }, placeId: npc.placeId, bits, turn }); }
  if (list.length) state.tabs = list; else delete state.tabs; return true;
}
// What was spent with this keeper comes out of the account first. Coins go back to the purse that had just paid.
export function payFromTab(state, id, spent, { limits }) {
  const t = tabWith(state, id); if (!t || spent <= 0) return null;
  const used = Math.min(spent, t.bits); if (state.purse.bits + used > limits.bits) return null;
  state.purse.bits += used; t.bits -= used; const left = t.bits, name = t.name; if (!left) { state.tabs = state.tabs.filter(x => x !== t); if (!state.tabs.length) delete state.tabs; }
  return { used, left, name, rest: spent - used };
}
export function tabText(x, money, l) {
  const n = x.name[l].split(' ')[0]; return l === 'es' ? 'De tu cuenta con ' + n + ': ' + money(x.used, l) + '. ' + (x.left ? 'Te quedan ' + money(x.left, l) + ' a favor.' : 'La cuenta queda en cero.') + (x.rest ? ' De tu bolsa: ' + money(x.rest, l) + '.' : '')
    : 'From your account with ' + n + ': ' + money(x.used, l) + '. ' + (x.left ? money(x.left, l) + ' left in your favor.' : 'The account is now empty.') + (x.rest ? ' From your purse: ' + money(x.rest, l) + '.' : '');
}
// Coins that really went to this house in the last few turns, from the engine's own ledger.
export function paidHere(state) {
  const at = state.location; return (state.history.outcomes || []).filter(o => o.turn > state.history.turns - PAID_LATELY && o.placeId === at.placeId && (o.siteId ?? null) === (at.siteId ?? null)).reduce((n, o) => n + (Number(/Actual coin change: -([1-9]\d*) Bits/u.exec(o.text.en)?.[1]) || 0), 0);
}
export function validateTabs(state, limits, fail) {
  if (state.tabs == null) return;
  // Somebody the save has let go of takes no money along: the account is only read when they are there.
  if (!Array.isArray(state.tabs) || !state.tabs.length || state.tabs.length > MAX_TABS || new Set(state.tabs.map(t => t?.npc)).size !== state.tabs.length) fail('tabs');
  for (const t of state.tabs) if (!t || Object.keys(t).some(k => !['npc', 'name', 'placeId', 'bits', 'turn'].includes(k)) || typeof t.npc !== 'string' || !['en', 'es'].every(l => typeof t.name?.[l] === 'string' && t.name[l].length <= 120) || typeof t.placeId !== 'string' || !int(t.bits, 1, limits.bits) || !int(t.turn, 0, 1e7)) fail('tab');
}
