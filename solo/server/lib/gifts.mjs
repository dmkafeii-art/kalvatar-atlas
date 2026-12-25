// Who a thing is for. "Uno para Nell, uno para Didi y uno para mí", "botas para los tres", "le doy un par a Nell y otro
// a Didi": the goods end with the people named, not in the player's pack. Words only; the engine moves the goods.
import { fold } from './continuity.mjs';

const B = '(?<![\\p{L}])', L = '(?![\\p{L}])';
const clean = s => fold(s).replace(/[“”«»"*_¡!()]/gu, ' ').replace(/\s+/gu, ' ').trim();
const COUNT = { dos: 2, two: 2, ambos: 2, ambas: 2, both: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5 };
const first = p => fold(p.name).split(' ')[0];
const ALL = new RegExp(`${B}(?:(?:para|a|for|to) (?:nosotr[oa]s |all |the |l[oa]s |us )*(dos|tres|cuatro|cinco|two|three|four|five)(?: of us)?(?! (?:anclas?|mareas?|olas?|anchors?|tides?|bits?|horas?|hours?|dias?|days?))|(?:para|for) (?:tod[oa]s|ambos|both of us|all of us|everyone|cada (?:uno|quien|cual)|each of us|el grupo|the group)|(?:un[oa]?|un par|one|a pair) (?:para|for) (?:cada (?:uno|quien|cual)|each(?: of us)?))${L}`, 'u');

// People named as receiving something, in order. `party`: who "the three of us" are, without the player.
export function receivers(text, people, party = []) {
  const t = clean(text), named = [];
  for (const p of people) {
    const n = first(p), m = t.match(new RegExp(`${B}(?:para|a|for|to|give|hand|get|buy)(?: (?:[\\p{L}]+) (?:y|and))* ${n}${L}`, 'u'));
    if (m) named.push({ id: p.id, at: t.indexOf(n, m.index) });
  }
  if (named.length) return named.sort((a, b) => a.at - b.at).map(x => x.id);
  const all = t.match(ALL); if (!all || !party.length) return [];
  const count = COUNT[all[1]] || null;
  return !count || count === party.length + 1 ? party.map(p => p.id) : [];
}
export const forMe = text => new RegExp(`${B}(?:para|for) (?:mi|me|myself)${L}`, 'u').test(clean(text));

// Who gets how many of each line. One line: one each, and all of it when only one person was named and the player was
// not. Several lines and as many people: one each, in the order said. Anything else stays with the player.
export function share(lines, ids, { mine = false } = {}) {
  if (!ids.length) return [];
  if (lines.length === 1) {
    const qty = lines[0].qty, each = ids.length === 1 && !mine ? qty : 1;
    return each * ids.length <= qty ? ids.map(id => ({ id, line: 0, qty: each })) : [];
  }
  return lines.length === ids.length ? ids.map((id, line) => ({ id, line, qty: lines[line].qty })) : [];
}

const GIVES = new RegExp(`${B}(?:doy|damos|dar(?:le|les)?|regal(?:o|amos|arle|arles)|entreg(?:o|amos|arle|arles)|repart(?:o|imos|ir)|toma|tomen|ten|tengan|(?:es|son|va|van) para|se (?:queda|quedan|ponen|pone)|give|hand|share|is for|are for|take your|here are your)${L}`, 'u');
const NO = new RegExp(`${B}(?:no|nunca|si|cuando|manana|luego|not|never|don'?t|if|when|tomorrow|later)${L}`, 'u');
const COINS = new RegExp(`${B}(?:anclas?|mareas?|olas?|orsal(?:es|s)?|monedas?|dinero|anchors?|tides?|bits?|coins?|money|beso|abrazo|gracias|la mano|kiss|hug|thanks)${L}`, 'u');
const STOP = new Set('un una unos unas el la los las mi mis tu tus su sus de del a y para par pares otro otra otros otras cada uno le les doy damos regalo regalamos entrego toma ten the an my your his her their one pair pairs of to for and give hand good new that this'.split(' '));
const words = s => clean(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && !STOP.has(w));
const same = (a, b) => a === b || a.length > 3 && b.length > 3 && a.replace(/e?s$/u, '') === b.replace(/e?s$/u, '');
const kin = { calzado: 'botas', zapatos: 'botas', footwear: 'boots', shoes: 'boots' };

// { key, ids } to hand over now, or null. `last` is the key of what was bought last.
export function handsOver(text, items, people, party, { note = false, last = null } = {}) {
  const t = clean(text);
  if (!t || t.length > 300 || !note && /[?¿]/u.test(text) || !GIVES.test(t) || NO.test(t) || COINS.test(t)) return null;
  let ids = receivers(text, people, party);
  if (!ids.length) ids = people.filter(p => new RegExp(`^${first(p)}\\s*,`, 'u').test(clean(text)) || new RegExp(`${B}${first(p)}(?: y [\\p{L}]+| and [\\p{L}]+)? se (?:pone|ponen|queda|quedan)${L}|${B}y ${first(p)} se (?:ponen|quedan)${L}`, 'u').test(t)).map(p => p.id);
  if (!ids.length && /(?<![\p{L}])(?:repart\p{L}+|share)(?![\p{L}])/u.test(t)) ids = party.map(p => p.id);
  if (!ids.length) return null;
  const names = new Set(people.flatMap(p => words(p.name))), said = words(t).map(w => kin[w] || w).filter(w => !names.has(w));
  const fits = items.map(i => ({ i, n: ['en', 'es'].reduce((n, l) => Math.max(n, words(i.name[l]).filter(o => said.some(w => same(w, o))).length), 0) })).filter(x => x.n);
  const enough = x => x.qty >= ids.length;
  const best = fits.filter(x => x.n === Math.max(...fits.map(y => y.n))).map(x => x.i);
  // Of two things with that name, never the pair on the player's own feet while a new one is in the pack.
  const pool = best.filter(enough).filter((x, _, all) => !x.own || all.every(y => y.own));
  const it = pool.length === 1 ? pool[0] : pool.find(x => x.key === last) || null;
  if (it) return { key: it.key, ids };
  const pronoun = !fits.length && /(?<![\p{L}])(?:par|pares|un[oa]|otr[oa]s?|suy[oa]s?|l[oa]s? suy[oa]s?|pair|pairs|one|other|theirs|hers|his)(?![\p{L}])/u.test(t);
  const recent = pronoun && last && items.find(x => x.key === last && enough(x));
  return recent ? { key: recent.key, ids } : null;
}
