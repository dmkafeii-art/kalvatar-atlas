// Whether somebody is a woman or a man, once the player has said so. The GM used to answer "understood" and read the old
// description again a few turns later. Here it is kept with the person, in this save only: it outranks a description, a
// role or an earlier line, and it never changes the Atlas.
import { fold } from './continuity.mjs';

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'), B = '(?<!\\p{L})', E = '(?!\\p{L})';
const called = n => [...new Set(Object.values(n.name || {}).flatMap(v => [fold(v), fold(v).split(/\s+/u)[0]]))].filter(x => x.length > 2);
const nameRe = n => B + '(?:' + called(n).map(esc).join('|') + ')' + E;
const F = '(?:mujer(?:es)?|chicas?|ninas?|muchachas?|jovencitas?|femenin[ao]s?|ellas?|wom[ae]n|girls?|female|she)', M = '(?:hombres?|varon(?:es)?|chicos?|ninos?|muchachos?|jovencitos?|masculin[ao]s?|m[ae]n|boys?|male|he)';
// "Es mujer de Orlen" is a marriage; "es una chica lista" still says what she is.
const IS = (w, neg = '') => `(?: (?:tambien|en realidad|ya|actually|also|really))? ${neg}(?:es|son|is|are)(?: (?:una?|unas|unos|an?|the))?(?: (?:young|joven))? ${w}${E}(?! (?:de|of) )`;
export function readKnownAs(text, people) {
  const out = new Map();
  for (const part of fold(text).replace(/[^.!?¿\n;]*\?/gu, ' ').replace(/["“”«»]/gu, ' ').split(/[.!;\n¿]+/u)) {
    if (!part.trim() || /(?<!\p{L})(?:si|if|parece|quizas?|tal vez|maybe|creo que|looks like|disfrazad[oa]|disguised|como si|as if)(?!\p{L})/u.test(part)) continue;
    for (const n of people) {
      const N = nameRe(n), list = `${N}(?:(?:,| y| e| and) \\p{L}+)*`, before = `(?:\\p{L}+(?:,| y| e| and) )*${N}`;
      const says = (w, neg) => new RegExp(`(?:${list}|${before})${IS(w, neg)}`, 'u').test(part);
      const f = says(F) || says(M, '(?:no |not )') || new RegExp(`${N} (?:isn['’]?t|is not) (?:a )?${M}${E}`, 'u').test(part) || new RegExp(`(?:refier\\p{L}*|habl\\p{L}*|trat\\p{L}*|refer) .{0,20}${N}.{0,14}(?:en femenino|como ella|as she|as her)${E}`, 'u').test(part);
      const m = says(M) || says(F, '(?:no |not )') || new RegExp(`${N} (?:isn['’]?t|is not) (?:a )?${F}${E}`, 'u').test(part) || new RegExp(`(?:refier\\p{L}*|habl\\p{L}*|trat\\p{L}*|refer) .{0,20}${N}.{0,14}(?:en masculino|como el|as he|as him)${E}`, 'u').test(part);
      // "No es hombre, es mujer" says one thing twice; two different things say nothing.
      if (new RegExp(`${N}[^.]{0,30}(?:no es|is not|isn['’]?t)[^.]{0,20}${M}${E}[^.]{0,14}(?:es|is|sino)[^.]{0,10}${F}${E}`, 'u').test(part)) out.set(n.id, 'f');
      else if (new RegExp(`${N}[^.]{0,30}(?:no es|is not|isn['’]?t)[^.]{0,20}${F}${E}[^.]{0,14}(?:es|is|sino)[^.]{0,10}${M}${E}`, 'u').test(part)) out.set(n.id, 'm');
      else if (f !== m) out.set(n.id, f ? 'f' : 'm');
    }
  }
  return out;
}
// What the save itself still remembers of an earlier correction, so that nobody has to say it again.
export function recallKnownAs(state) {
  const people = Object.values(state.npcs).filter(n => n.met && !n.unnamed && !n.knownAs); if (!people.length) return;
  for (const r of (state.history.recent || []).filter(x => x.action === 'ooc' || x.action === 'direction')) for (const [id, g] of readKnownAs(r.summary, people)) state.npcs[id].knownAs = g;
}
export const knownAsNote = (state, text, here, lang) => {
  const t = fold(text), rows = Object.values(state.npcs).filter(n => n.knownAs && (here.includes(n.id) || state.party.companions.includes(n.id) || new RegExp(nameRe(n), 'u').test(t))).slice(0, 8);
  return rows.length ? { people: rows.map(n => (n.name[lang] || n.name.en) + ': ' + (n.knownAs === 'f' ? 'she, ella' : 'he, él')).join('; '), rule: 'Set by the player. Outranks lore, roles and earlier lines.' } : null;
};
// A slip in the finished prose, only where it cannot be anybody else: one person named in the sentence, nobody else in
// the one before (unless a line of dialogue opens here), and the pronoun after the name.
const opens = (f, n) => { const at = f.search(new RegExp(nameRe(n), 'u')), q = f.slice(0, at).search(/["“«]/u); return q >= 0; };
export function mendPronouns(narration, people, others = []) {
  let changed = false, prev = [];
  const all = [...people, ...others.filter(o => !people.some(p => p.id === o.id))];
  const text = String(narration || '').replace(/[^.!?…\s][^.!?…\n]*[.!?…]*/gu, s => {
    const f = fold(s), named = all.filter(n => new RegExp(nameRe(n), 'u').test(f)), was = prev; prev = named;
    if (named.length !== 1 || !named[0].knownAs || !opens(f, named[0]) && was.some(n => n.id !== named[0].id)) return s;
    const at = f.search(new RegExp(nameRe(named[0]), 'u')), head = s.normalize('NFC').slice(0, at), tail = s.normalize('NFC').slice(at), g = named[0].knownAs;
    if (fold(s).length !== s.normalize('NFC').length) return s;
    const fixed = g === 'f' ? tail.replace(/(?<!\p{L})(sin|con|para|por|de|a|hacia|contra|tras|entre|sobre|que|y|como) él(?!\p{L})/gu, '$1 ella').replace(/(?<!\p{L})without him(?!\p{L})/gu, 'without her').replace(/(?<!\p{L})(to|with|for|from|at|of) him(?!\p{L})/gu, '$1 her')
      : tail.replace(/(?<!\p{L})(sin|para|por|hacia|contra|tras|sobre) ella(?!\p{L})/gu, '$1 él').replace(/(?<!\p{L})(to|with|for|from|without) her(?= *[,.;:!?…»”"]|$)/gu, '$1 him');
    if (fixed !== tail) changed = true; return head + fixed;
  });
  return changed ? text : narration;
}
export function validateKnownAs(n, fail) { if (n.knownAs !== undefined && !['f', 'm'].includes(n.knownAs)) fail('npc known as'); }
