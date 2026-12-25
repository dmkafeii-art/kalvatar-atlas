// Whoever lives in the house the player visits. The story said "mi hermana Merit" or "mamá está preocupada", and at the
// door nobody could answer, because the save had never heard of them. This only reads who was told of; the engine
// brings them into the scene.
import { fold } from './continuity.mjs';

const B = '(?<![\\p{L}])', E = '(?![\\p{L}])';
const KIN = [
  ['mother', 'Madre', 'mama|madre|mami|mother|mom|mum|mama'], ['father', 'Padre', 'papa|padre|papi|father|dad'],
  ['little sister', 'Hermana pequeña', 'hermanita|hermana (?:pequena|menor)|little sister|younger sister'], ['little brother', 'Hermano pequeño', 'hermanito|hermano (?:pequeno|menor)|little brother|younger brother'],
  ['sister', 'Hermana', 'hermana|(?:older |elder )?sister'], ['brother', 'Hermano', 'hermano|(?:older |elder )?brother'],
  ['grandmother', 'Abuela', 'abuel(?:a|ita)|grandmother|grandma'], ['grandfather', 'Abuelo', 'abuel(?:o|ito)|grandfather|grandpa'],
  ['aunt', 'Tía', 'tia|aunt'], ['uncle', 'Tío', 'tio|uncle'],
];
const ABSENT = new RegExp(`${B}(?:muri\\p{L}*|muert[oa]|fallec\\p{L}*|difunt[oa]|perdi(?:o|mos)? a|lejos|en otra (?:isla|ciudad)|nunca conoc\\p{L}*|no tengo|died|dead|passed away|late|lost|far away|another (?:island|city)|never (?:met|knew))${E}`, 'u');
const NAME = "([A-Z][\\p{L}'’-]{2,20})";
const bare = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '');
export const isHouse = name => /(?<!\p{L})(?:casas?|casita|hogar|apartamento|house|home|cottage|apartment)(?!\p{L})/iu.test(name || '');

// [{ kin: {en, es}, name }], at most four. `others` are the first names of everybody else who may speak of a family.
export function kinTold(texts, host, others = []) {
  const found = new Map(), gone = new Set(), h = fold(host).split(' ')[0];
  for (const raw of texts) {
    const text = String(raw || '');
    for (const part of text.split(/(?<=[.!?…])\s+|\n+/u)) {
      const f = fold(part);
      for (const [en, es, words] of KIN) {
        const m = f.match(new RegExp(`${B}(?:${words})${E}`, 'u')); if (!m) continue;
        // "La madre de Nell", "Nell's mother" is another family.
        const near = f.slice(Math.max(0, m.index - 24), m.index + m[0].length + 24);
        if (others.some(o => o !== h && new RegExp(`(?:de|of) ${o}${E}|${B}${o}'s `, 'u').test(near))) continue;
        if (en === 'sister' && /hermana (?:pequena|menor)|(?:little|younger) sister/u.test(f) || en === 'brother' && /hermano (?:pequeno|menor)|(?:little|younger) brother/u.test(f)) continue;
        if (ABSENT.test(near)) { gone.add(en); continue; }
        const called = bare(part).match(new RegExp(`${B}(?:${words})(?:,? | de ${h},? |,? (?:se llama|is called|is named) )${NAME}`, 'iu'))?.[1];
        const name = called && /^\p{Lu}/u.test(called) && fold(called) !== h && !others.includes(fold(called)) ? part.normalize('NFC').match(/[\p{L}'’-]+/gu).find(w => bare(w) === called) || called : null;
        const old = found.get(en); if (!old || !old.name && name) found.set(en, { kin: { en, es }, name });
      }
    }
  }
  return [...found].filter(([k]) => !gone.has(k)).map(x => x[1]).slice(0, 4);
}
