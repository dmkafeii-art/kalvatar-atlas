// "Cámbiame dos Orsales por diez Anclas, cincuenta Mareas y quinientas Olas", said at the Reckoners' counter: the same
// exchange the bank panel makes, in words. Value never changes; anything that does not add up is left to the talk.
import { fold } from './continuity.mjs';
import { COIN_VALUES, coinsForBits, coinTotal } from './banking.mjs';

const UNITS = { orsal: 'orsals', orsals: 'orsals', orsales: 'orsals', ancla: 'anchors', anclas: 'anchors', anchor: 'anchors', anchors: 'anchors', marea: 'tides', mareas: 'tides', tide: 'tides', tides: 'tides', ola: 'bits', olas: 'bits', bit: 'bits', bits: 'bits' };
const UNIT = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|'), KEYS = Object.keys(COIN_VALUES);
const ONES = { un: 1, una: 1, uno: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9 };
const TEENS = { diez: 10, ten: 10, once: 11, eleven: 11, doce: 12, twelve: 12, trece: 13, thirteen: 13, catorce: 14, fourteen: 14, quince: 15, fifteen: 15, dieciseis: 16, sixteen: 16, diecisiete: 17, seventeen: 17, dieciocho: 18, eighteen: 18, diecinueve: 19, nineteen: 19, veinticinco: 25 };
const TENS = { veinte: 20, twenty: 20, treinta: 30, thirty: 30, cuarenta: 40, forty: 40, cincuenta: 50, fifty: 50, sesenta: 60, sixty: 60, setenta: 70, seventy: 70, ochenta: 80, eighty: 80, noventa: 90, ninety: 90 };
const HUNDREDS = { cien: 100, ciento: 100, doscient: 200, trescient: 300, cuatrocient: 400, quinient: 500, seiscient: 600, setecient: 700, ochocient: 800, novecient: 900 };
const hundred = w => HUNDREDS[w] || HUNDREDS[w.replace(/[oa]s$/u, '')] || 0;
// Number words to digits: "quinientas cincuenta y dos" is 552, "two thousand five hundred" is 2500.
export function digits(text) {
  const parts = fold(text).split(/([^\p{L}\p{N}]+)/u), out = [];
  for (let i = 0; i < parts.length; i++) {
    let total = 0, cur = 0, last = 0, j = i, end = -1;
    for (; j < parts.length; j += 2) {
      const w = parts[j], gap = j > i ? parts[j - 1] : ' '; if (!/^ +$/u.test(gap)) break;
      if (end >= 0 && (w === 'y' || w === 'and')) { const n = parts[j + 2]; if (w === 'y' ? last >= 20 && last < 100 && ONES[n] : last >= 100 && (ONES[n] || TEENS[n] || TENS[n])) continue; break; }
      const h = hundred(w);
      if ((w === 'mil' || w === 'thousand') && !total) { total = (cur || 1) * 1000; cur = 0; last = 1000; }
      else if (w === 'hundred' && cur > 0 && cur < 10) { cur *= 100; last = 100; }
      else if (h && !cur) { cur = h; last = h; }
      else if (TENS[w] && (!cur || last >= 100)) { cur += TENS[w]; last = TENS[w]; }
      else if (TEENS[w] && (!cur || last >= 100)) { cur += TEENS[w]; last = 10; }
      else if (ONES[w] && (!cur || last >= 20)) { cur += ONES[w]; last = 1; }
      else break;
      end = j;
    }
    if (end >= 0) { out.push(String(total + cur)); i = end; } else out.push(parts[i]);
  }
  return out.join('');
}
const none = () => ({ orsals: 0, anchors: 0, tides: 0, bits: 0 });
// Coins side by side are one amount: "10 anclas, 50 mareas y 500 olas".
function groups(t) {
  const out = []; let last = null;
  for (const m of t.matchAll(new RegExp('(?<![\\p{L}\\p{N}.,])(\\d{1,7}) (?:monedas de )?(' + UNIT + ')(?!\\p{L})', 'gu'))) {
    if (!last || !/^\s*(?:,\s*)?(?:(?:y|and|con|mas|plus|with)\s*)?$/u.test(t.slice(last.end, m.index))) out.push(last = { coins: none(), start: m.index, end: 0 });
    last.coins[UNITS[m[2]]] += Number(m[1]); last.end = m.index + m[0].length;
  }
  return out;
}
const same = (a, b) => KEYS.every(k => a[k] === b[k]);
// All of `bits` in one coin and, for what does not fit, the smaller ones.
function inUnit(bits, unit) { const out = none(); let left = bits; for (const k of KEYS.slice(KEYS.indexOf(unit))) { out[k] = Math.floor(left / COIN_VALUES[k]); left %= COIN_VALUES[k]; } return out; }
// What is given and what comes back, when the text says both and they are worth the same.
export function readExchange(text, purse = null) {
  const t = digits(text), g = groups(t), into = '(?:por|en|a|for|into|to)(?: (?:puras?|solo|all|only))?';
  for (let i = 0; i + 1 < g.length; i++) if (new RegExp('^\\s*' + into + '\\s*$', 'u').test(t.slice(g[i].end, g[i + 1].start))) {
    const give = g[i].coins, get = g[i + 1].coins, a = coinTotal(give), b = coinTotal(get);
    if (a && a === b && !same(give, get)) return { give, get, bits: a };
    if (a && b && a !== b) return { mismatch: [a, b] };
  }
  const one = new RegExp('^\\s*' + into + ' (' + UNIT + ')(?!\\p{L})', 'u');
  for (const x of g) { const m = one.exec(t.slice(x.end)); if (m) { const bits = coinTotal(x.coins), get = inUnit(bits, UNITS[m[1]]); if (bits && !same(get, x.coins)) return { give: x.coins, get, bits }; } }
  const all = new RegExp('(?<!\\p{L})(?:todo|todas mis monedas|todo mi dinero|everything|all my (?:coins|money)) ' + into + ' (' + UNIT + ')(?!\\p{L})', 'u').exec(t);
  if (all && purse && coinTotal(purse)) { const get = inUnit(coinTotal(purse), UNITS[all[1]]); if (!same(get, purse)) return { give: { ...purse }, get, bits: coinTotal(purse) }; }
  return null;
}
const CHANGE = /(?<!\p{L})(?:cambi\p{L}*|(?:ex)?chang(?:e|es|ing)|swap|break|convert\p{L}*|conviert\p{L}*)(?!\p{L})/u;
const THAT = /(?<!\p{L})(?:l[oa]s? cambi\p{L}*|cambi\p{L}*(?:l[oae]s?|me|nos)|cambi\p{L}* (?:me |nos )?(?:eso|esto|es[oa]s|est[oa]s|las monedas|el dinero|los orsales)|haz(?:me)? (?:el|ese) cambio|(?:exchange|change|swap|break|convert) (?:it|that|them|those|the coins))(?! de )(?!\p{L})/u;
const YES = /^(?:si|dale|hazlo|haz(?:me)? eso|claro|ok|okay|va|vale|adelante|perfecto|de una|yes|sure|do it|go ahead|please|por favor|deal)(?!\p{L})/u;
const NOT = /(?<!\p{L})(?:no|nunca|todavia|manana|luego|despues|cuant[oa]s?|not|don't|never|later|tomorrow|how much|how many)(?!\p{L})/u;
// The player's line, alone or as the answer to what was just agreed ("cámbiame eso", "sí, dale").
export function exchangeAsked(text, last, purse) {
  const f = fold(text).replace(/["“”«»*¿?¡!]/gu, ' ').replace(/\s+/gu, ' ').trim(), words = f.split(' ').length;
  if (!f || NOT.test(f)) return null;
  if (CHANGE.test(f)) { const own = readExchange(text, purse); if (own) return own; if (words > 14 || !THAT.test(f) || groups(digits(f)).length) return null; }
  else if (words > 6 || !YES.test(f)) return null;
  if (!last || !CHANGE.test(fold((last.player || '') + ' ' + (last.reply || '')))) return null;
  for (const said of [last.reply, last.player]) { const x = readExchange(said || '', null); if (x?.get) return x; }
  return null;
}
// The purse afterwards, or null when those very coins are not in it.
export function exchangePurse(purse, x) {
  const have = purse.coins || coinsForBits(purse.bits);
  if (!KEYS.every(k => have[k] >= x.give[k])) return null;
  return Object.fromEntries(KEYS.map(k => [k, have[k] - x.give[k] + x.get[k]]));
}
const NAMES = { es: { orsals: ['Orsal', 'Orsales'], anchors: ['Ancla', 'Anclas'], tides: ['Marea', 'Mareas'], bits: ['Ola', 'Olas'] }, en: { orsals: ['Orsal', 'Orsals'], anchors: ['Anchor', 'Anchors'], tides: ['Tide', 'Tides'], bits: ['Bit', 'Bits'] } };
export const coinList = (coins, l) => KEYS.filter(k => coins[k]).map(k => coins[k] + ' ' + NAMES[l][k][coins[k] === 1 ? 0 : 1]).join(' · ');
export const exchangeText = x => ({ en: 'Coins exchanged: ' + coinList(x.give, 'en') + ' for ' + coinList(x.get, 'en') + '. The value is the same.', es: 'Cambio hecho: ' + coinList(x.give, 'es') + ' por ' + coinList(x.get, 'es') + '. El valor es el mismo.' });
