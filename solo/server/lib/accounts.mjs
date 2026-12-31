// The player's accounts, for the journal: work paid ahead and until when, and the last coins that went to people or
// through an account. The engine writes it from what it settles; a player's aside may put on record a wage already paid.
// Nothing here moves money, and no model decides a figure.
import { coinAmounts, coinSpans, fold } from './continuity.mjs';

export const MAX_WAGES = 16, MAX_LOG = 40, MONTH = 36, KINDS = ['credit', 'deposit', 'spent', 'closed', 'wages', 'paid'];
const DAY = 1440, int = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b, w = s => new RegExp('(?<!\\p{L})(?:' + s + ')(?!\\p{L})', 'u');
const N = { un: 1, una: 1, el: 1, del: 1, este: 1, otro: 1, a: 1, an: 1, one: 1, the: 1, this: 1, another: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10 };
const WORK = w('trabajo|trabajar|sueldos?|salarios?|jornal(?:es)?|servicios?|empleo|work|working|wages?|salary|salaries|services?'), OTHER = w('renta|alquiler|cuarto|habitacion|deudas?|posada|comidas?|cenas?|rent|room|debts?|inn|meals?|dinners?|loan|prestamo|regalo|gift');
const SALARY = w('sueldos?|salarios?|jornal(?:es)?|wages?|salary|salaries');
const SPAN = new RegExp('(?<!\\p{L})(\\d{1,3}|' + Object.keys(N).join('|') + ') (?:proximos? |siguientes? |next |whole |full )?(dias?|days?|jornadas?|ciclos?|cycles?|semanas?|weeks?|mes|meses|months?)(?!\\p{L})', 'u');

// { days|null }: "un mes de trabajo", "el sueldo del mes", "their wages". Rent, food, debts and gifts are not work.
export function readWork(text) {
  const t = fold(text); if (OTHER.test(t)) return null;
  const m = SPAN.exec(t); if (!SALARY.test(t) && !(m && WORK.test(t))) return null;
  const n = m ? Number(m[1]) || N[m[1]] || 0 : 0, unit = m && (/^(?:mes|month)/u.test(m[2]) ? MONTH : /^(?:sem|week)/u.test(m[2]) ? 7 : /^(?:jorn|cicl|cycl)/u.test(m[2]) ? 10 : 1);
  return { days: n && n * unit <= 365 ? n * unit : null };
}
// "(hoy le pagué a Didi y a Merit un mes de trabajo)": already done, so it is written down and never charged.
export function readWagePaid(note) {
  const t = fold(note); if (/[?¿]/u.test(t) || w('no|not|never|nunca|si|if|manana|tomorrow|voy a|quiero|will').test(t)) return null;
  if (!w('pague|pagamos|he pagado|hemos pagado|ya (?:esta|estan) pag[oa]d?[oa]?s?|(?:i|we) (?:already |have |just )*paid|(?:is|are) (?:already )?paid').test(t)) return null;
  const work = readWork(note); if (!work) return null; const a = [...new Set(coinAmounts(note))]; return a.length > 1 ? null : { days: work.days, bits: a[0] || null, ago: w('ayer|yesterday').test(t) ? 1 : 0 };
}
// "Les pago 1 Ancla a cada una, a Didi y a Merit, por un mes de trabajo": [{ npc, bits }], 'unclear' when the text does not
// say how much is whose, or null when it is no such payment. A few days' hire keeps its own bargain (deals.mjs).
export function readWagePay(text, people, { judge = () => null } = {}) {
  const raw = String(text || ''), t = fold(raw).replace(/\*/gu, ' '); if (/["“”«»?¿]/u.test(raw) || judge(raw) || !w('pago|pagamos|doy|damos|entrego|entregamos|(?:i|we) (?:pay|give|hand)').test(t)) return null;
  const work = readWork(raw); if (!work || work.days && work.days < 10 && !SALARY.test(t)) return null;
  const named = people.map(n => ({ npc: n.id, at: Math.min(...Object.values(n.name).flatMap(v => [fold(v), fold(v).split(' ')[0]]).map(v => { const m = w(v.replace(/[^\p{L}\p{N} ]/gu, '.')).exec(t); return m ? m.index : Infinity; })) })).filter(x => x.at < Infinity).sort((a, b) => a.at - b.at), spans = coinSpans(raw);
  if (!named.length || !spans.length) return null;
  if (spans.length === named.length) return named.map((x, i) => ({ npc: x.npc, bits: spans[i].bits }));
  if (spans.length === 1 && w('cada (?:un[oa]|cual)|each|apiece').test(t)) return named.map(x => ({ npc: x.npc, bits: spans[0].bits }));
  return 'unclear';
}
const book = s => s.accounts ||= { wages: [], log: [] };
export function setWage(state, npc, { bits, days, ago = 0, extend = false }, turn) {
  const b = book(state), now = state.time.elapsedMinutes, old = b.wages.find(x => x.npc === npc.id), from = extend && old?.until > now ? old.until : Math.max(0, now - ago * DAY);
  const list = b.wages.filter(x => x.npc !== npc.id); if (list.length >= MAX_WAGES) list.shift();
  const row = { npc: npc.id, name: { en: npc.name.en, es: npc.name.es }, bits: bits || null, until: days ? from + days * DAY : null, turn }; b.wages = [...list, row]; return row;
}
export const paidAhead = (state, id) => state.accounts?.wages.find(x => x.npc === id && x.until > state.time.elapsedMinutes) || null;
export const daysLeft = (state, row) => row.until == null ? null : Math.ceil((row.until - state.time.elapsedMinutes) / DAY);
export function logMove(state, kind, npc, bits, turn, day) {
  if (!(bits > 0)) return; const b = book(state); b.log = [...b.log, { kind, name: { en: npc.name.en, es: npc.name.es }, bits, turn, day }].slice(-MAX_LOG);
}
export function validateAccounts(state, limits, fail) {
  const a = state.accounts; if (a == null) return;
  const name = x => ['en', 'es'].every(l => typeof x.name?.[l] === 'string' && x.name[l].length <= 120), only = (x, k) => x && Object.keys(x).every(y => k.includes(y));
  if (!only(a, ['wages', 'log']) || !Array.isArray(a.wages) || a.wages.length > MAX_WAGES || !Array.isArray(a.log) || a.log.length > MAX_LOG) fail('accounts');
  for (const x of a.wages) if (!only(x, ['npc', 'name', 'bits', 'until', 'turn']) || typeof x.npc !== 'string' || !name(x) || x.bits !== null && !int(x.bits, 1, limits.bits) || x.until !== null && !int(x.until, 0, 1e9) || !int(x.turn, 0, 1e7)) fail('account wages');
  for (const x of a.log) if (!only(x, ['kind', 'name', 'bits', 'turn', 'day']) || !KINDS.includes(x.kind) || !name(x) || !int(x.bits, 1, limits.bits) || !int(x.turn, 0, 1e7) || !int(x.day, 0, 1e6)) fail('account log');
}
