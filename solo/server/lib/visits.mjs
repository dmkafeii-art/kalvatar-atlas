// Going to somebody's house the way people say it: "let's go back to Lilibeth's", "I lead her home to Marco's",
// "la llevo a lo de Lilibeth". The readers of homes and story trips know the plain sentence; this finds the visit in
// ordinary words and hands them that sentence. It reads words only: whose house exists, and the walk, are the engine's.
import { fold } from './continuity.mjs';

const E = '(?![\\p{L}])', B = '(?<![\\p{L}])';
const NAME = "(\\p{L}[\\p{L}-]{2,20}(?: \\p{L}[\\p{L}-]{2,20})?)", HOUSE = '(?:house|home|place|cottage|rooms?|flat|apartment)';
// What may follow a bare "Lilibeth's": the end, or something that is not another thing of hers.
const REST = "(?= *(?:$|(?:together|with|again|now|then|and|to|before|after|while|as|so|for|hand|arm|side|through|along|by|on|in|at|under|without|quickly|slowly|quietly|instead|first|already|please)(?![\\p{L}])))";
const GO_EN = "(?:go|going|head|heading|walk|walking|travel|travelling|traveling|return|returning|get|run|running|hurry|stroll|ride|come|move|set off|set out|start off|make (?:my|our) way|follow|lead|take|bring|carry|guide|escort|accompany)";
const EN = new RegExp(`${B}${GO_EN}${E}(?: [\\p{L}'-]+){0,7}? (?:to|toward|towards|into|for) (?:my (?:teacher|friend|sister|brother|mother|father|aunt|uncle|cousin|neighbou?r|boss|mentor) )?${NAME}(?:(?:'s|') ${HOUSE}${E}|s ${HOUSE}${E}|(?:'s|(?<=s)')${REST})`, 'iu');
const GO_ES = "(?:voy|vamos|vayamos|vamonos|vuelvo|volvemos|volvamos|volver|regreso|regresamos|regresemos|regresar|ir|irnos|irme|camino|caminamos|caminemos|corro|corremos|paso|pasamos|entro|entramos|llego|llegamos|llevo|llevamos|llevame|llevanos|guio|acompano|me dirijo|nos dirigimos|me voy|nos vamos|partimos|salimos|seguimos)";
const ES = new RegExp(`${B}${GO_ES}${E}(?: [\\p{L}]+){0,7}? (?:(?:a|hasta|hacia|para|en) )?(?:(?:la )?(?:casa|casita|hogar) de|donde|lo de|al? hogar de) (?:(?:mi|nuestr[oa]) (?:maestr[oa]|amig[oa]|herman[oa]|madre|padre|ti[oa]|prim[oa]|vecin[oa]|jef[ea]) )?${NAME}${E}`, 'iu');
// Somebody else going, a plan, a memory or a doubt moves nobody.
const NOT = new RegExp(`${B}(?:no|not|never|nunca|tampoco|don't|won't|can't|cannot|didn't|if|si|unless|tomorrow|manana|later|luego|mas tarde|someday|algun dia|tonight|esta noche|yesterday|ayer|maybe|perhaps|quizas?|tal vez|should|could|might|would|deberi\\p{L}+|podri\\p{L}+|remember|recuerdo|tell|ask|told|asked|send|sends|dile|digo|pido|they|he|she|you|ellos|ellas|used to|solia|solian|imagine|imagino|think|pienso|wonder|dream|sueno)${E}`, 'u');
const ENOUGH = new RegExp(`^(?:the|this|that|these|those|his|her|their|your|our|my|its|today|tonight|what|there|here|where|captain|el|la|los|las|un|una|ella|ellos|mi|tu|su|alguien|nadie|todos|quien|estaba|vive|vivimos)$`, 'u');
const even = s => String(s || '').normalize('NFC').replace(/[’‘]/gu, "'").replace(/\s+/gu, ' ');

// `known`: the names the save or the last lines already hold. A name in small letters has to be one of them.
export function spokenVisit(text, lang, known = []) {
  const src = even(text), names = new Map(known.flatMap(k => { const f = fold(k); return [[f, k], [f.split(' ')[0], k.split(' ')[0]]]; }));
  if (!src.trim() || src.length > 500) return null;
  for (const raw of src.split(/[.!;:\n()*"“”«»,]+|(?<=\?)/u)) {
    const part = raw.trim(); if (!part || /[?¿]/u.test(part)) continue;
    // "Before she wakes" says when, not who goes.
    const head = part.split(new RegExp(`${B}(?:before|while|until|antes de|mientras|hasta que)${E}`, 'iu'))[0];
    for (const rule of lang === 'es' ? [ES, EN] : [EN, ES]) {
      const m = head.match(rule); if (!m) continue;
      if (NOT.test(fold(head.slice(0, m.index + m[0].length)))) break;
      let words = m[1].split(' ');
      // In Spanish the second word may already be the rest of the sentence ("de Lilibeth antes").
      if (words.length > 1 && !/^\p{Lu}/u.test(words[1]) && !names.has(fold(words.join(' ')))) words = words.slice(0, 1);
      const name = words.join(' '), f = fold(name), saved = names.get(f);
      if (ENOUGH.test(f.split(' ')[0]) || !saved && !/^\p{Lu}/u.test(name)) break;
      const who = saved || name;
      return { name: who, plain: lang === 'es' ? 'Voy a casa de ' + who : 'I go to ' + who + "'s house" };
    }
  }
  return null;
}
// The rules of the machine are not something a narrator says: "isn't currently available as a travel destination".
const MACHINE = /(?:available|valid|registered|listed|offered|recogni[sz]ed) (?:as an? )?(?:travel )?(?:destination|location|action|route|option)|travel destination|(?:journey|trip|walk|move) (?:hasn['’]t|has not|cannot|can['’]t) (?:yet )?(?:beg[au]n|started|start|begin|be (?:made|completed|resolved))|(?:is|isn['’]t|not) (?:currently )?(?:an? )?(?:available|unlocked) (?:in|for|to) (?:the (?:game|system|engine)|travel)|(?:disponible|v[aá]lid[oa]|registrad[oa]) como (?:un )?(?:destino|lugar|ruta)|destino (?:de viaje )?(?:disponible|v[aá]lido|registrado)|(?:viaje|trayecto|traslado|recorrido) (?:todav[ií]a |a[uú]n )?no (?:ha (?:comenzado|empezado)|puede (?:comenzar|empezar|resolverse)|est[aá] disponible)|no (?:est[aá]|figura) (?:actualmente )?disponible (?:como|para viajar)|(?:no|a[uú]n|todav[ií]a|ahora mismo|cuando|en cuanto)(?![\p{L}])[^.!?]{0,60}(?:disponibles?|habilitad[oa]s?)[^.!?]{0,20}(?:la |las |una |esa |de )?acci[oó]n(?:es)?(?![\p{L}])|en cuanto est[eé]n? (?:disponibles?|habilitad[oa]s?)|(?:no|not|n['’]t|once|when)\b[^.!?]{0,60}\b(?:actions?|options?)\b[^.!?]{0,40}\b(?:available|enabled|unlocked)\b|(?:don['’]t|do not) (?:currently )?have (?:the|an) (?:available )?action\b|once (?:they are|they['’]re|it is|it['’]s) available, (?:we|you|i) can/iu;
export const machineTalk = sentence => MACHINE.test(sentence);
// The narration without those sentences. What people say between quotes is never touched.
export function withoutMachineTalk(text) {
  let removed = 0;
  const out = String(text || '').split(/("[^"\n]*"|“[^”\n]*”|«[^»\n]*»)/u).map((part, i) => i % 2 ? part : part.split(/(?<=[.!?…])(?=\s)/u).filter(s => { const bad = machineTalk(s); if (bad) removed++; return !bad; }).join('')).join('').replace(/\n{3,}/gu, '\n\n').trim();
  return { text: out, removed };
}
// "We", "us", "I take his hand and lead him": the player does not go alone.
const TOGETHER = new RegExp(`${B}(?:we|us|let's|together|both|with (?:him|her|them|you)|(?:lead|take|bring|walk|guide|pull|carry) (?:him|her|them|you)|(?:his|her|their|your) (?:hand|arm)|vamos|vayamos|vamonos|volvemos|volvamos|regresamos|regresemos|caminamos|nos|juntos|juntas|con (?:el|ella|ellos|ellas)|contigo|(?:la|lo|las|los|te) (?:llevo|guio|acompano)|de la mano|su mano|tu mano)${E}`, 'u');
export const goesTogether = text => TOGETHER.test(fold(even(text)));
