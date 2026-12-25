// At the counter. People do not order from a list: "pago los tres pares", "nos los llevamos", "queremos botas buenas
// para los tres", "(cóbrame ya)". This reads the wish and puts it in the one form the engine already prices, charges
// and delivers. It never sets a price and never charges by itself.
import { fold, coinAmounts } from './continuity.mjs';

const B = '(?<![\\p{L}])', L = '(?![\\p{L}])', re = s => new RegExp(B + '(?:' + s + ')' + L, 'u');
const PAY = re("pag(?:o|ar|arle|arte|arlos|arlas|arlo|arla|amos|uemos|a|ale|ue|ueles?)|cobr(?:a|e|ar|ame|anos|eme|enos|ale|as)|aqui (?:tiene|tienes|tienen|esta|estan|van?)|pay|paying|charge (?:me|us)|ring (?:me|us|it) up|here (?:is|are|you go)|here's");
const HANDS = re('(?:le|te|les) (?:doy|entrego|damos|entregamos)|(?:i|we) (?:give|hand)');
const BUY = re("(?:le |les )?regal(?:o|amos|arle|arles)|compr(?:o|a|ar|arlos|arlas|arlo|arla|amos|emos|ale|ales)|(?:nos|me) (?:l[oa]s? )?llev(?:o|amos|ar|aremos|are)|l[oa]s? (?:llevo|llevamos|quiero|queremos)|quiero|queremos|quisiera|buy|purchase|(?:i|we)(?:'ll| will)? (?:take|want|get)|(?:i|we)'d like");
const ASK = re("cuanto|cuanta|precio|que (?:cuesta|cuestan|valen?)|how much|price|what (?:do|does|would) (?:they|it|that)");
const STOP = re("propina|tip|gratuity|devolver|devuelv\\p{L}*|vend(?:o|er|emos)|sell|refund|return");
const NOT = re("no|nunca|tampoco|todavia no|aun no|don'?t|do not|not|never|si|cuando|manana|luego|despues|tal vez|quizas?|if|when|tomorrow|later|maybe|perhaps");
const NUMBERS = { un: 1, una: 1, uno: 1, one: 1, a: 1, dos: 2, two: 2, ambos: 2, ambas: 2, both: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6 };
const NUM = '(\\d{1,2}|' + Object.keys(NUMBERS).filter(w => !['a', 'un', 'una', 'uno', 'one'].includes(w)).join('|') + ')';
const GARMENT = "(?:botas?|botines?|zapatos?|calzado|vestidos?|trajes?|ropa|camisas?|pantalon(?:es)?|abrigos?|conjuntos?|atuendos?|boots?|shoes?|footwear|dress(?:es)?|gowns?|suits?|clothes|clothing|outfits?|shirts?|trousers|coats?)";
const MAKE = "(?:buen[oa]s?|fin[oa]s?|elegantes?|sencill[oa]s?|comod[oa]s?|resistentes?|de (?:puerto|gala|trabajo|calidad|viaje|cuero|diario|salon|seda)|a (?:la )?medida|hechura (?:de puerto|probada)|good|fine|elegant|plain|sturdy|harbou?r|formal|silk|fitted|working|leather)";
const THING = new RegExp(`${B}((?:(?:good|fine|elegant|plain|sturdy|harbou?r|formal|silk|fitted|working|leather) )*${GARMENT}(?:(?: y| and|,)? ${MAKE})*)${L}`, 'gu');
const plainText = s => fold(s).replace(/[“”«»"*_¡!¿?()]/gu, ' ').replace(/\s+/gu, ' ').trim();
const num = w => Number(w) || NUMBERS[w] || null;

export function thingIn(text) {
  const hits = [...plainText(text).replace(/(?:shoe|boot|dress|clothes|clothing|suit) (?:shop|store)|tienda de [\p{L}]+/gu, ' ').matchAll(THING)].map(m => m[1].replace(/,/gu, ''));
  return hits.sort((a, b) => b.split(' ').length - a.split(' ').length)[0] || null;
}
export function howMany(text) {
  const t = plainText(text), direct = t.match(new RegExp(`${B}${NUM} (?:pares?|pairs?|${GARMENT}|juegos?|unidades)${L}`, 'u')) || t.match(new RegExp(`${B}(?:good |fine |harbou?r )?${NUM} (?:good|fine|harbou?r|buen[oa]s) `, 'u'));
  if (direct) return num(direct[1]);
  const people = t.match(new RegExp(`${B}(?:para|for) (?:nosotr[oa]s |l[oa]s |the |all |us )*${NUM}(?: of us)?${L}`, 'u')) || t.match(new RegExp(`${B}(?:l[oa]s|the|all) ${NUM}${L}(?! (?:anclas?|mareas?|olas?|orsal\\p{L}*|anchors?|tides?|bits?|horas?|hours?))`, 'u'));
  if (people) return num(people[1]);
  const each = [...t.matchAll(new RegExp(`${B}(?:para|for) (?!(?:llevar|el|la|que|the|a|now|ya|comer)${L})[\\p{L}]+`, 'gu'))].length;
  return each > 1 ? each + (/(?:para|for) [\p{L}]+ (?:y|and) (?!para|for)[\p{L}]+$/u.test(t) ? 1 : 0) : null;
}

// { kind: 'pay' | 'buy' | 'ask', name, qty, paid } or null. `heard` is what was just said across the counter.
export function atTheTill(text, { note = false, heard = '', others = [] } = {}) {
  const t = plainText(text);
  if (!t || t.length > 300 || STOP.test(t)) return null;
  const asks = ASK.test(t);
  if (!asks && (!note && /[?¿]/u.test(text) || NOT.test(/^[^\p{L}]*(?:sí|si,)/iu.test(String(text)) ? t.replace(/^si[ ,]+/u, '') : t))) return null;
  const kind = asks ? 'ask' : PAY.test(t) || HANDS.test(t) && coinAmounts(t).length ? 'pay' : BUY.test(t) ? 'buy' : null;
  if (!kind) return null;
  const past = thingIn(heard), noun = s => s && s.match(new RegExp(GARMENT, 'u'))[0].slice(0, 4);
  // "Las buenas", with boots on the counter, are good boots.
  const make = !thingIn(t) && past && t.match(new RegExp(`${B}(?:l[oa]s?|the) (${MAKE})(?: ones?)?${L}`, 'u'));
  const own = make ? past.match(new RegExp(GARMENT, 'u'))[0] + ' ' + make[1] : thingIn(t), pairs = /(?:pares|pairs|pair)(?![\p{L}])/u.test(t), many = howMany(t);
  // "Le pago a Didi" settles with Didi, not with the shop.
  if (others.some(n => new RegExp(`^${fold(n)}(?: [\\p{L}'’-]+)?\\s*[,:]`, 'u').test(fold(text).trim())) && !own && !pairs) return null;
  if (kind === 'pay' && !own && !pairs && others.some(n => new RegExp(`${B}(?:a|to|pay) ${fold(n)}${L}`, 'u').test(t))) return null;
  const them = /(?<![\p{L}])(?:l[oa]s?|todo|todos|todas|eso|esos|esas|cuenta|total|them|it|those|all|everything|bill)(?![\p{L}])|(?:arl|irl)[oa]s?(?![\p{L}])/u.test(t);
  // Wanting something else ("quiero un beso", "queremos salir") is not shopping.
  if (kind !== 'pay' && !own && !pairs && !(them && /compr|llev|buy|take/u.test(t))) return null;
  if (kind === 'ask' && !own && !pairs) return null;
  // "las botas", after talking of good boots, are those boots.
  const name = own && (!past || noun(own) !== noun(past) || own.split(' ').length > 1) ? own : past || own;
  return { kind, name, own: Boolean(own) && !make, qty: many || (past ? howMany(heard) : null), said: many, pairs, paid: coinAmounts(t).reduce((a, b) => a + b, 0) || null };
}
