// The note Nell writes you, the flower she puts in your hand: a small thing somebody gives the player in the story is
// really theirs. This module reads it from the finished prose, and only there: who gave it, what it is, and whether it
// truly changed hands. A thing held out waits for the player to take it. It has no price, no grade and no power, it
// never comes from a sale, an errand or a sentence about something else, and at most one is kept in a scene.
import { aboutElsewhere, fold1, nfc } from './fiction.mjs';
import { amountsIn } from './narrator/review.mjs';
import { everyday } from './receipts.mjs';

export const MEMENTO = Object.freeze({ apart: 4, text: 200 });
// What may be kept: [id, Spanish, English, name es, name en]. Anything else is left to the story.
const THINGS = [
  ['bouquet', 'ramos?|ramillete|ramitos?', 'bouquet|posy|nosegay|bunch of (?:wild)?flowers', 'Ramo de flores', 'Bunch of flowers'],
  ['wreath', 'corona de flores|guirnalda', 'flower crown|crown of flowers|garland', 'Corona de flores', 'Crown of flowers'],
  ['rose', 'rosa', 'rose', 'Rosa', 'Rose'], ['daisy', 'margarita', 'daisy', 'Margarita', 'Daisy'], ['lily', 'lirio|azucena', 'lily', 'Lirio', 'Lily'],
  ['violet', 'violeta', 'violet', 'Violeta', 'Violet'], ['carnation', 'clavel', 'carnation', 'Clavel', 'Carnation'], ['jasmine', 'jazmin', 'jasmine', 'Jazmín', 'Jasmine'],
  ['flower', 'flor|florecilla|florecita', 'flower|blossom|bloom|wildflower', 'Flor', 'Flower'],
  ['sprig', 'ramita', 'sprig', 'Ramita', 'Sprig'], ['leaf', 'hoja seca|hoja prensada|hoja de (?:arce|roble|laurel|menta)', '(?:pressed|dry|dried|maple|oak|laurel) leaf', 'Hoja prensada', 'Pressed leaf'],
  ['note', 'nota|notita|papelito|trozo de papel|pedazo de papel|papel doblado|recado', 'note|folded paper|scrap of paper|slip of paper|piece of paper', 'Nota', 'Note'],
  ['letter', 'carta', 'letter', 'Carta', 'Letter'], ['poem', 'poema|versos', 'poem|verses', 'Poema', 'Poem'],
  ['drawing', 'dibujo|dibujito|boceto|retrato', 'drawing|sketch|doodle|portrait', 'Dibujo', 'Drawing'],
  ['ribbon', 'cinta|lazo|cordon trenzado', 'ribbon|bow of ribbon|braided cord', 'Cinta', 'Ribbon'], ['bracelet', 'pulsera|brazalete de hilo', 'bracelet|wristband', 'Pulsera', 'Bracelet'],
  ['handkerchief', 'panuelo', 'handkerchief|kerchief', 'Pañuelo', 'Handkerchief'], ['shell', 'concha|caracola|caracolita', 'shell|seashell', 'Concha', 'Shell'],
  ['pebble', 'piedrecita|piedrita|guijarro|canto rodado', 'pebble|little stone|smooth stone|small stone', 'Piedrecita', 'Pebble'], ['feather', 'pluma', 'feather', 'Pluma', 'Feather'],
  ['button', 'boton', 'button', 'Botón', 'Button'], ['carving', 'figurilla|figurita|tallita|talla de madera', 'figurine|(?:little |small |wooden )?carving', 'Figurilla', 'Figurine'],
  ['doll', 'munequito|munequita|muneca de trapo', 'rag doll|little doll', 'Muñequita', 'Little doll'], ['lock', 'mechon de (?:su )?(?:pelo|cabello)', 'lock of (?:her |his |their )?hair', 'Mechón de pelo', 'Lock of hair'],
];
const WHAT = i => THINGS.map(t => t[i]).join('|');
const DET = { es: '(?:una?|unos|unas|su|sus|el|la|los|las|otra?|esta?|este|ese|esa|aquella?) ', en: '(?:an?|her|his|their|the|this|that|another|one|some) ' };
const MOD = { es: '(?:(?!(?:de|del|para|y|que|como)\\b)\\p{L}+ ){0,2}', en: '(?:(?!(?:for|to|of|and|that|like)\\b)[\\p{L}-]+,? ){0,3}' };
const thing = l => `(${DET[l]}${MOD[l]}(${WHAT(l === 'es' ? 1 : 2)}))(?!\\p{L})`;
const B = '(?<!\\p{L})', MID = { es: '(?:[^.!?…;:"“«]{0,40}? )??', en: '(?:[^.!?…;:"“«]{0,40}? )??' };
const HAND = { es: '(?:la mano|las manos|la palma|los dedos|tu mano|tus manos|tu palma|tus dedos|tu bolsillo|el bolsillo|tu chaqueta|tu abrigo|tu solapa|la solapa|tu pelo|tu cabello|el pelo|la oreja|tu oreja|tu muneca|la muneca|tu mochila|tu bolsa)', en: 'your (?:\\p{L}+ )?(?:hands?|palms?|fingers|pocket|coat|lapel|hair|ear|wrist|pack|bag|collar|buttonhole)' };
const PUT = { es: '(?:pone|desliza|mete|deja|coloca|deposita|prende|esconde|guarda|ata|anuda)', en: '(?:puts|slips|presses|tucks|places|slides|drops|pins|ties|lays|sets|hides)' };
// Given: it is in the player's hands when the sentence ends. Offered: it waits for them.
const GIVEN = {
  es: [`${B}te (?:da|entrega|regala|obsequia) ${MID.es}${thing('es')}`, `${B}(?:te )?${PUT.es} ${MID.es}${thing('es')}[^.!?…;:"“«]{0,40}? (?:en|entre|tras|detras de|dentro de|a|bajo) ${HAND.es}`, `${B}(?:te )?${PUT.es} (?:en|entre|tras|detras de|dentro de|a|bajo) ${HAND.es} ${MID.es}${thing('es')}`],
  en: [`${B}(?:gives|hands) you ${thing('en')}`, `${B}(?:gives|hands) ${thing('en')} to you(?!\\p{L})`, `${B}${PUT.en} ${thing('en')}[^.!?…;:"“«]{0,40}? (?:in|into|onto|to|between|behind|on|around) ${HAND.en}`],
};
const OFFERED = {
  es: [`${B}te (?:tiende|ofrece|extiende|alcanza|acerca|muestra|ensena|deja|pasa) ${MID.es}${thing('es')}`],
  en: [`${B}(?:offers|holds out|extends|passes|leaves|shows) (?:you |out )?${thing('en')}(?: (?:to|for) you)?`],
};
const RX = Object.fromEntries(['es', 'en'].map(l => [l, { given: GIVEN[l].map(s => new RegExp(s, 'u')), offered: OFFERED[l].map(s => new RegExp(s, 'u')) }]));
const TAKES = { es: '(?:tomo|acepto|cojo|recibo|guardo|me quedo(?: con)?|recojo|agarro|me guardo|tomas|aceptas|coges|recibes|guardas|recoges)', en: '(?:i|you|we) (?:gladly |gently |then )?(?:take|accept|keep|pick up|receive|tuck|pocket|put away)' };
// "…una flor y te la da", "…a note and slips it into your pocket": the thing was named just before.
const IT = {
  es: new RegExp(`${B}te l[oa]s? (?:da|entrega|regala|obsequia|ata|prende|anuda|${PUT.es.slice(3)}(?!\\p{L})`, 'u'),
  en: new RegExp(`${B}(?:(?:gives|hands) it to you|(?:gives|hands) you it|${PUT.en} it [^.!?…;:"“«]{0,30}?(?:in|into|onto|to|between|behind|on|around) ${HAND.en})(?!\\p{L})`, 'u'),
};
const LAST = Object.fromEntries(['es', 'en'].map(l => [l, new RegExp(B + thing(l), 'gu')]));
// Conditions and plans cover the whole sentence; a "no" only its own clause.
const SUPPOSED = {
  es: /(?<!\p{L})(?:si|casi|quisiera|querria|podria|iba a|cuando|como si|promete|manana|ayer|antes|ojala|finge|a cambio|vende|precio)(?!\p{L})/u,
  en: /(?<!\p{L})(?:if|almost|would|could|might|going to|when|as if|as though|promises|tomorrow|yesterday|pretends|in exchange|sells|price)(?!\p{L})/u,
};
const DENIED = { es: /(?<!\p{L})(?:no|nunca|jamas|sin)(?!\p{L})/u, en: /(?<!\p{L})(?:not|never|without)(?!\p{L})|n['’]t(?!\p{L})/u };
const clauseOf = s => s.split(/[,;:]|(?<!\p{L})(?:y|pero|and|but)(?!\p{L})/u).at(-1);
const HEDGED = { es: { test: s => SUPPOSED.es.test(s) || DENIED.es.test(s) }, en: { test: s => SUPPOSED.en.test(s) || DENIED.en.test(s) } };
// "Una carta para el capitán", "a note to take to the docks": an errand, not a present.
const ERRAND = { es: /^[^.!?…]{0,60}?(?<!\p{L})(?:para (?!ti(?!\p{L})|que (?:la|lo|te) (?:recuerdes|guardes|tengas|leas)|que no )|dirigid[oa] a|a nombre de)/u, en: /^[^.!?…]{0,60}?(?<!\p{L})(?:for (?!you(?!\p{L})|luck)|addressed to|to (?:deliver|take|bring|carry|show|sign))/u };
const LEADS = /^(?:ella|el|elle|she|he|they|luego|entonces|despues|then|and|y|pero|but|finally|por fin|al final|ahora|now)$/u;
const sentences = text => nfc(text).replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu, q => ' '.repeat(q.length)).split(/(?<=[.!?…\n])/u);
const wordsOf = s => fold1(s).match(/\p{L}+/gu) || [];
const kindOf = (word, lang) => THINGS.find(t => new RegExp(`^(?:${t[lang === 'es' ? 1 : 2]})$`, 'u').test(word));

const detail = (line, end) => nfc(line).slice(end).match(/^(?: (?!(?:y|and|en|in|into|entre|tras|sin|a|to|mientras|while|as|behind|between|under|on|bajo|sobre|detras)(?!\p{L}))[^,.;:!?…]{1,60}?)?(?=[,.;:!?…]| (?:y|and|en|in|into|entre|tras|mientras|while|as|behind|between|under|on|bajo|sobre|detras)(?!\p{L})|$)/u)?.[0] || '';
function find(line, lang, which, before = '') {
  const s = fold1(line);
  if (/[?¿]/u.test(s) || amountsIn(line).length) return null;
  const read = (text, folded, start, at, m1, word) => {
    const what = kindOf(word, lang), end = at + m1.length, bare = nfc(text).slice(at, end), phrase = (bare + detail(text, end)).trim();
    if (!what || aboutElsewhere(text, at, m1.length) || ERRAND[lang].test(folded.slice(end)) || !everyday(phrase)) return null;
    // "Te da la carta" in an inn is the bill of fare.
    if (lang === 'es' && what[0] === 'letter' && /^(?:la|las) /u.test(fold1(bare))) return null;
    return { what, start, phrase };
  };
  const stands = (from, to) => !SUPPOSED[lang].test(s.slice(0, to)) && !DENIED[lang].test(clauseOf(s.slice(0, from))) && !DENIED[lang].test(s.slice(from, to));
  for (const re of RX[lang][which]) {
    const m = re.exec(s); if (!m || !stands(m.index, m.index + m[0].length)) continue;
    const f = read(line, s, m.index, m.index + m[0].indexOf(m[1]), m[1], m[2]); if (f) return f;
  }
  if (which !== 'given') return null;
  const it = IT[lang].exec(s); if (!it || !stands(it.index, it.index + it[0].length)) return null;
  // Its name: the last small thing of this sentence, or of the one before.
  for (const text of [nfc(line).slice(0, it.index), sentences(before).filter(x => x.trim()).at(-1) || '']) {
    const f = fold1(text), m = [...f.matchAll(LAST[lang])].at(-1); if (!m) continue;
    const r = read(text, f, 0, m.index, m[1], m[2]); return r && { ...r, start: it.index };
  }
  return null;
}
// Whose hand it came from: the person named in the sentence, or, without a name, whoever the prose was following.
function giverOf(line, start, before, people, speaker) {
  const clause = nfc(line).slice(0, start), named = p => wordsOf(p.name)[0], ws = wordsOf(clause);
  const hit = people.map(p => ({ p, i: ws.lastIndexOf(named(p)) })).filter(x => x.i >= 0).sort((a, b) => b.i - a.i)[0];
  if (hit) return hit.p.id;
  const own = clause.split(/[,;]/u).at(-1).trim(), first = own.match(/^\p{L}+/u)?.[0] || '';
  // Somebody the save does not know ("una niña te da…", "Orlen gives you…"): still a gift, from nobody it can name.
  if (first && !LEADS.test(fold1(first)) && (/^(?:una?|el|la|los|las|the|an?) \p{L}/iu.test(own) || /^\p{Lu}/u.test(first) && ws.length <= 2)) return null;
  const last = people.map(p => ({ p, i: wordsOf(before).lastIndexOf(named(p)) })).filter(x => x.i >= 0).sort((a, b) => b.i - a.i)[0];
  return last?.p.id || people.find(p => p.id === speaker)?.id || (people.length === 1 ? people[0].id : null);
}
function scan(text, lang, which, people, speaker) {
  let before = '';
  for (const line of sentences(text)) { const f = find(line, lang, which, before); if (f) return { ...f, npc: giverOf(line, f.start, before, people, speaker), after: text.slice(before.length + line.length) }; before += line; }
  return null;
}
const takes = (text, what, lang) => { const s = fold1(text); return !/[?¿]/u.test(s) && !HEDGED[lang].test(s) && new RegExp(`${B}${TAKES[lang]}(?: con \\p{L}+)? (?:${DET[lang]}${MOD[lang]}(?:${what[lang === 'es' ? 1 : 2]})|it|them)(?!\\p{L})`, 'u').test(s) || lang === 'es' && !/[?¿]/u.test(s) && !HEDGED.es.test(s) && /(?<!\p{L})(?:l[oa]s? (?:tomo|acepto|cojo|guardo|recojo|agarro|tomas|aceptas|coges|guardas|recoges)|me l[oa]s? (?:guardo|quedo))(?!\p{L})/u.test(s); };

// people: [{ id, name, trader }] here now. said: the player's own line. last: the previous reply, in this same place.
export function readMemento({ narration, last = '', said = '', people = [], speaker = null, lang }) {
  const l = lang === 'es' ? 'es' : 'en', now = scan(narration, l, 'given', people, speaker), ok = f => f && !people.find(p => p.id === f.npc)?.trader ? { kind: f.what[0], npc: f.npc, phrase: f.phrase } : null;
  if (now) return ok(now);
  const held = scan(narration, l, 'offered', people, speaker);
  if (held && takes(held.after, held.what, l)) return ok(held);
  const waiting = scan(last, l, 'given', people, null) ? null : scan(last, l, 'offered', people, null);
  return waiting && takes(said, waiting.what, l) ? ok(waiting) : null;
}
// "La nota dice: «No llegues tarde.»": the words stay with the paper.
export function paperWords(narration) {
  const m = /(?<!\p{L})(?:nota|carta|papel|papelito|poema|recado|note|letter|paper|poem)(?!\p{L})[^.!?…"“«]{0,60}?(?<!\p{L})(?:dice|pone|lee|reza|says?|reads?|escrit[oa]|written)(?!\p{L})[^.!?…"“«]{0,30}["“«]([^"”»\n]{2,400})["”»]/iu.exec(nfc(narration));
  return m ? m[1].replace(/[\u0000-\u001f\u007f]+/gu, ' ').trim().slice(0, MEMENTO.text - 4).trim() : null;
}
const PAPER = new Set(['note', 'letter', 'poem']);
const fits = v => String(v || '').replace(/\s+/gu, ' ').trim().slice(0, MEMENTO.text).trim();
const TITLE = /^(?:captain|capitana?|sir|lady|lord|master|mistress|maestr[oa]|don|dona|doctora?|madre|padre|mother|father|old|vieja?|viejo|the|el|la|a|an|un|una|senora?|mr|mrs|brother|sister|hermana?|hermano)$/u;
const short = v => { const ws = String(v || '').split(' '); return ws.length < 2 || !/^\p{Lu}/u.test(ws[0]) || TITLE.test(fold1(ws[0]).replace(/\.$/u, '')) ? String(v || '') : ws[0]; };
export function keepMemento(state, found, { turn, day, lang, limits, giver: who }) {
  const giver = who && { en: short(who.en), es: short(who.es) };
  const t = THINGS.find(x => x[0] === found.kind), kept = state.inventory.filter(i => i.memento);
  if (!t || kept.some(i => turn - i.acquiredTurn < MEMENTO.apart)) return null;
  const es = t[3] + (giver ? ' de ' + giver.es : ''), en = t[4] + (giver ? ' from ' + giver.en : ''), id = 'custom:item:' + turn;
  if (state.inventory.length >= limits.inventory || state.inventory.some(i => i.id === id)) return null;
  // A second flower from the same person is another flower, with its own day.
  const n = kept.filter(i => i.memento.kind === t[0] && i.memento.npc === (found.npc ?? null)).length, more = n ? ' (' + (n + 1) + ')' : '';
  const item = { id, localId: id, name: { en: (en + more).slice(0, 120), es: (es + more).slice(0, 120) }, qty: 1, source: 'alpha-inventory', acquiredTurn: turn, memento: { kind: t[0], npc: found.npc ?? null, day },
    details: { kind: 'other', description: fits(found.phrase.charAt(0).toUpperCase() + found.phrase.slice(1)), origin: '', acquisition: lang === 'es' ? 'Un regalo' + (giver ? ' de ' + giver.es : '') + ', día ' + day : 'A gift' + (giver ? ' from ' + giver.en : '') + ', day ' + day, documentation: '', assessment: '' } };
  state.inventory.push(item);
  return item;
}
// Its words, once: when it is given, or the first time the player reads it.
export function writePaper(state, words, item = null) {
  const blank = item ? [item] : state.inventory.filter(i => i.memento && PAPER.has(i.memento.kind) && !i.details.documentation);
  if (!words || blank.length !== 1 || !PAPER.has(blank[0].memento.kind) || blank[0].details.documentation) return false;
  blank[0].details = { ...blank[0].details, documentation: '«' + words + '»' };
  return true;
}
export function validateMementos(state, fail) {
  for (const i of state.inventory) {
    const m = i.memento; if (m == null) continue;
    if (i.source !== 'alpha-inventory' || typeof m !== 'object' || Object.keys(m).some(k => !['kind', 'npc', 'day'].includes(k)) || !THINGS.some(t => t[0] === m.kind) || m.npc !== null && typeof m.npc !== 'string' || !Number.isInteger(m.day) || m.day < 1 || m.day > 1e7) fail('memento');
  }
}
