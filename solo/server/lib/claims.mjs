// What the player says about their own life while playing: "Lilibeth is my teacher", "my room at Lilibeth's", "my house".
// The table answers yes, and. This only reads words; the engine saves the person and the place in this save alone.
// Coins, goods, ranks and people of the Atlas are never granted here, and neither is a partner: that takes two.
import { fold } from './continuity.mjs';

const T = [
  ['Teacher', 'Maestro', 'Maestra', 'maestr[oa]|profesor[a]?|mentor[a]?|tutor[a]?|teacher|mentor|tutor'],
  ['Healer', 'Sanador', 'Sanadora', 'curander[oa]|sanador[a]?|healer'],
  ['Mother', 'Madre', 'Madre', 'madre|mama|mother|mom|mum'], ['Father', 'Padre', 'Padre', 'padre|papa|father|dad'],
  ['Sister', 'Hermana', 'Hermana', 'hermana|sister'], ['Brother', 'Hermano', 'Hermano', 'hermano|brother'],
  ['Grandmother', 'Abuela', 'Abuela', 'abuela|grandmother|grandma'], ['Grandfather', 'Abuelo', 'Abuelo', 'abuelo|grandfather|grandpa'],
  ['Aunt', 'Tía', 'Tía', 'tia|aunt'], ['Uncle', 'Tío', 'Tío', 'tio|uncle'], ['Cousin', 'Primo', 'Prima', 'prim[oa]|cousin'],
  ['Godmother', 'Madrina', 'Madrina', 'madrina|godmother'], ['Godfather', 'Padrino', 'Padrino', 'padrino|godfather'],
  ['Friend', 'Amigo', 'Amiga', '(?:viej[oa] |mejor |old |best |childhood )?(?:amig[oa]|friend)(?: de (?:la )?infancia)?'],
  ['Neighbor', 'Vecino', 'Vecina', 'vecin[oa]|neighbou?r'], ['Boss', 'Jefe', 'Jefa', 'jef[ea]|boss|employer'],
];
const TIE = '(?:' + T.map(x => x[3]).join('|') + ')', MY = '(?:[Mm]i|[Mm]y|[Nn]uestr[oa]|[Oo]ur)', OLD = '(?:(?:old|antigu[oa]|querid[oa]|dear) )?';
const NAME = "([A-Z][\\p{L}'-]{2,20}(?: (?:[Dd]el? |of )?[A-Z][\\p{L}-]{2,20})?)", B = '(?<![\\p{L}])', E = '(?![\\p{L}])';
const NOT_NAME = new Set('the my our mi nuestra nuestro she her his ella este esta eso pero and but then luego entonces cuando when dm gm sir captain capitan voy vamos hola hello yes hey bueno'.split(' '));
const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '').replace(/[’‘]/gu, "'").replace(/\s+/gu, ' ').trim();
const outside = s => String(s || '').replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu, ' . ');
const sentences = s => plain(outside(s)).split(/(?<=[.!?;])\s+|[*()\n]+/u).filter(x => x && !/[?¿]/u.test(x) && !new RegExp(B + "(?:no|not|never|nunca|\\p{L}+n't|cannot|if|si|finjo|miento|pretend|lie)" + E, 'iu').test(x.replace(/^\s*(?:no|si),\s*/iu, '')));
const named = n => { const s = n?.replace(/'s$/u, '').replace(/'$/u, '').trim(); return s && !NOT_NAME.has(fold(s).split(' ')[0]) ? s : null; };
// The name as the player wrote it, accents and all.
const written = (name, text) => name && name.split(' ').map(w => String(text).normalize('NFC').match(/[\p{L}'’-]+/gu)?.map(x => x.replace(/['’]s?$/u, '')).find(x => plain(x) === w) || w).join(' ');
const tieOf = w => { const t = fold(w), x = T.find(x => new RegExp('^(?:' + x[3] + ')$', 'u').test(t)); return x ? { en: x[0], es: /(?:a|a de (?:la )?infancia)$/u.test(t) ? x[2] : x[1] } : null; };

// Greeting or touching somebody puts them in the scene; mentioning them does not.
const HERE = new RegExp(B + "(?:saludo|saludamos|abrazo|hablo con|hablamos con|le (?:digo|doy|pregunto|cuento|muestro)|veo a|me encuentro (?:a|con)|i (?:greet|hug|see|meet|wave (?:to|at)|talk to|speak (?:to|with)|ask|tell|give|show|hand)|we (?:greet|see|meet|talk to))" + E, 'iu');

// [{ name, tie: {en, es}, line }]; name is null for "she is my teacher", said of whoever the player is with.
export function claimedTies(text) {
  const out = [];
  for (const s of sentences(text)) {
    const add = (name, tie) => { const t = tieOf(tie), n = name === null ? null : named(name); if (t && (name === null || n) && !out.some(x => x.name && n && plain(x.name) === n)) out.push({ name: n && written(n, text), tie: t, line: s.slice(0, 180), here: HERE.test(s) }); };
    for (const m of s.matchAll(new RegExp(`${B}${MY} ${OLD}(${TIE}),? (?:(?:se llama|is called|is named) )?${NAME}`, 'gu'))) add(m[2], m[1]);
    for (const m of s.matchAll(new RegExp(`${B}${NAME}(?:,| es| era| fue| is| was|'s been| has been| ha sido| siempre ha sido) ${MY} ${OLD}(${TIE})${E}`, 'gu'))) add(m[1], m[2]);
    const she = s.match(new RegExp(`${B}(?:[Ee]lla es|[Ee]l es|[Ss]he is|[Ss]he's|[Hh]e is|[Hh]e's) ${MY} ${OLD}(${TIE})${E}`, 'u'));
    if (she && !out.length) add(null, she[1]);
  }
  return out.slice(0, 3);
}
const GO = new RegExp(B + "(?:voy|vamos|me voy|nos vamos|vuelvo|volvemos|regreso|regresamos|subo|subimos|entro|entramos|llego|llegamos|camino|caminamos|me dirijo|nos dirigimos|ir|volver|regresar|go|going|goes|head|heading|return|walk|get|enter|come)" + E, 'iu');
const LATER = new RegExp(B + '(?:manana|luego|despues|mas tarde|tomorrow|later|after|tonight|esta noche|algun dia|someday|leave|salgo|salimos|ayer|yesterday|tell|ask|dile|digo|pido|invit[eo]|let|que (?:vaya|venga|vuelva))' + E, 'iu');
// { host, own, room, goes, line }: a home at somebody's ("my room at Lilibeth's") or the player's own house.
export function claimedHome(text) {
  for (const s of sentences(text)) {
    const goes = GO.test(s) && !LATER.test(s), tie = `(?:${MY} ${OLD}${TIE},? )?`;
    const m = s.match(new RegExp(`${B}(?:(${MY} (?:cuarto|habitacion|recamara) ))?(?:(?:en|a|de|hasta|para) )?(?:(?:la )?casa de|donde|lo de|el taller de) ${tie}${NAME}`, 'u'))
      || s.match(new RegExp(`${B}(?:(${MY} (?:own )?(?:bed)?room )(?:at|in) )${tie}${NAME}(?:'s?)(?: (?:house|home|place|workshop))?`, 'u'))
      || s.match(new RegExp(`${B}()${tie}${NAME}'s? (?:house|home|place|workshop)${E}`, 'u'));
    const host = named(m?.[2]);
    if (host) return { host: written(host, text), own: false, room: Boolean(m[1]), goes, line: s.slice(0, 180) };
    // "The house of my teacher", with no name.
    const kin = s.match(new RegExp(`${B}(?:casa de|donde) ${MY} ${OLD}(${TIE})${E}|${B}${MY} ${OLD}(${TIE})'s (?:house|home|place)`, 'u'));
    if (kin) return { host: null, tie: tieOf(kin[1] || kin[2]), own: false, room: new RegExp(MY + ' (?:cuarto|habitacion|room)', 'u').test(s), goes, line: s.slice(0, 180) };
    if (goes && /^(?:(?:i|we) )?(?:go|head|return|walk|get)(?: back)? home(?![\p{L}])|^(?:(?:me|nos) )?(?:voy|vamos|vuelvo|volvemos|regreso|regresamos) a casa(?! de)(?![\p{L}])/iu.test(s)) return { host: null, own: true, bare: true, room: false, goes, line: s.slice(0, 180) };
    if (new RegExp(`${B}(?:[Mm]i casa|[Nn]uestra casa|[Mm]y (?:own )?(?:house|home)|[Oo]ur (?:house|home))${E}(?! (?:de|del|is in|esta en|town|island|pueblo|country))`, 'u').test(s) && (goes || new RegExp(B + '(?:vivo|vivimos|i live|we live|tengo|i have)' + E, 'iu').test(s))) return { host: null, own: true, room: false, goes, line: s.slice(0, 180) };
  }
  return null;
}
export const HISTORY = 'From the player’s own history: ';
