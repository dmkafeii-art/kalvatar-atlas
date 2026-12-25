// What the story just told, kept true. The DM may name a price for breakfast, let a room by word of mouth or send a
// stranger over without filling in any form; the player then pays, goes up or speaks to him, and must not be told that
// none of it exists. This only reads words. The engine sets the room's price, moves the coins and saves the person.
import { fold, coinAmounts, coinSpans } from './continuity.mjs';

const B = '(?<![\\p{L}])', L = '(?![\\p{L}])', re = (s, f = 'u') => new RegExp(B + '(?:' + s + ')' + L, f);
const flat = s => fold(s).replace(/[“”«»"*_¡!()]/gu, ' ').replace(/\s+/gu, ' ').trim();
const outside = s => String(s || '').replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu, ' ');

// ---------------------------------------------------------------- paying for what was told
const PAY = re("(?:(?:le|les|te) )?(?:pago|pagamos)|pagar(?:le|te|les)?|paguemos|cobra(?:me|nos|te)?|cobre(?:me|nos)?|(?:i|we)(?:'ll| will)? pay|(?:want|like|going|ready) to pay|pay|paying");
// Giving is paying only when it is coins that are given: "le doy pan a Nell" is not.
const HAND = re("(?:(?:le|les|te) )?(?:entrego|doy|damos|entregamos)|(?:i|we)(?:'ll| will)? (?:hand|give)|aqui (?:tiene|tienes|esta|estan)|here (?:is|are|you go)|here's");
const TAKE = re("(?:(?:quiero|queremos) (?:alquilar |reservar |tomar )?|tom(?:o|amos) |alquil(?:o|amos) |reserv(?:o|amos) |(?:take|rent|book|want) )(?:el|la|un|una|ese|esa|the|a|that|this)(?: private)? (?:cuarto|habitacion|recamara|room)(?! (?:con|de|del|with|of)(?![\\p{L}]))");
const STOP = re("attention|atencion|visita|visit|respects|propina|tip|gratuity|devolver|devuelv\\p{L}*|vend(?:o|er|emos)|sell|refund|ya (?:le |te )?(?:pague|pagamos|di)|already|deuda|debt|debo|owe|fine|multa");
const NOT = re("no|nunca|tampoco|don'?t|do not|not|never|won'?t|si|cuando|manana|luego|despues|tal vez|quizas?|if|when|tomorrow|later|maybe|perhaps");
export const ROOM = re('rooms?|habitacion(?:es)?|cuartos?|recamaras?');
export const FOOD = re("desayun\\p{L}*|almuerz\\p{L}*|cenas?|comidas?|platos?|breakfasts?|lunch(?:es)?|dinners?|suppers?|meals?|food|plates?|bread|loaf|pan(?:es)?|herrings?|arenques?|fish|pescados?|sopas?|soups?|stews?|guisos?|chowder|caldos?|quesos?|cheese|huevos?|eggs?|empanadas?|pies?|porridge|gachas|frutas?|fruit|mariscos?|carne|meat|sausages?|salchichas?|cakes?|pastel(?:es)?|dulces?|tea|te caliente|cafe|coffee|ale|cervezas?|vinos?|wine|bebidas?|drinks?|sidra|cider|leche|milk|jugos?|juice");
const GOODS = re("botas?|ropa|vestidos?|espadas?|dagas?|armas?|boots?|clothes|dress(?:es)?|swords?|daggers?|weapons?|pasajes?|boletos?|passage|tickets?|krysta\\p{L}*|joyas?|jewel\\p{L}*");
const CLOSED = re('pagad[oa]s?|saldad[oa]s?|cobrad[oa]s?|compras|compraste|pagas|le pagas|you (?:buy|purchase|pay|bought)|bought|paid|settled|charged|purse|monedero');
const EACH = re('cada (?:uno|una|quien|persona)|por (?:persona|cabeza)|each|apiece|per (?:head|person)|a head');

// The one price the latest replies put on the food or the room, or null when they name none or several.
export function toldPrice(replies, about, { near: close = false } = {}) {
  for (const reply of [...replies].reverse()) {
    const parts = fold(reply).split(/(?<=[.!?…”"»])\s+|\n+/u).filter(Boolean);
    const hits = parts.filter(p => coinAmounts(p).length && !CLOSED.test(p));
    if (!hits.length) continue;
    const near = hits.filter(p => about.test(p)), use = near.length ? near : !close && about.test(fold(reply)) ? hits : [];
    if (!use.length) continue;
    const bits = [...new Set(use.flatMap(p => coinAmounts(p)))];
    return bits.length === 1 ? { bits: bits[0], each: use.some(p => EACH.test(p)) } : null;
  }
  return null;
}
// { kind: 'room' | 'meal', bits: said by the player or null, named } or null.
export function toldPayment(text, { replies = [], judge = () => null } = {}) {
  const t = flat(outside(text)) || flat(text);
  if (!t || t.length > 300 || /[?¿]/u.test(text) || STOP.test(t) || NOT.test(t.replace(/^si,? /u, '')) || GOODS.test(t)) return null;
  const why = judge(text); if (why && !['speech', 'empty'].includes(why)) return null;
  const amounts = coinAmounts(t), pays = PAY.test(t) || HAND.test(t) && amounts.length > 0, takes = TAKE.test(t);
  if (amounts.length > 1 || !pays && !takes) return null;
  const bits = amounts[0] ?? null, last = replies.at(-1) || '';
  const said = ROOM.test(t) && !/quarter|cuarto de hora/u.test(t) ? 'room' : FOOD.test(t) ? 'meal' : null;
  // Renting to sleep at once, or a room nobody has talked about, already has its own path.
  if (said === 'room' && (re('sleep|rest|duermo|dormimos|dormir|descans\\p{L}*').test(t) || !pays && !replies.some(r => ROOM.test(fold(r))))) return null;
  if (said) return said === 'meal' && !pays ? null : { kind: said, bits, named: true };
  // "I pay the three Bits", "le pago": whatever was priced a moment ago.
  if (!pays || /(?<![\p{L}])(?:for|por) (?!that|it|everything|all|both|us|eso|ello|todo|tod[oa]s|l[oa]s dos|nosotr[oa]s)[\p{L}]/u.test(t)) return null;
  for (const near of [true, false]) {
    const priced = [['room', ROOM], ['meal', FOOD]].map(([kind, about]) => ({ kind, price: toldPrice([last], about, { near }) })).filter(x => x.price);
    if (priced.length > 1) return null;
    if (priced.length) { const { kind, price } = priced[0]; return bits == null || bits === price.bits || price.each ? { kind, bits, named: false } : null; }
  }
  return null;
}
// What was paid for, in the player's words when they said it: "bread and smoked herring".
export function mealName(text, lang) {
  const t = String(text || '').replace(/[*"“”«»()]/gu, ' ').replace(/\s+/gu, ' ');
  const m = t.match(/(?<![\p{L}])(?:for|por)\s+(?:(?:the|a|an|our|my|el|la|los|las|un|una|nuestr[oa]s?|mi|del?)\s+)?([^.,;:!?]{3,60})/iu)?.[1]?.trim();
  return m && FOOD.test(fold(m)) && !coinSpans(m).length ? m : lang === 'es' ? 'la comida' : 'the meal';
}
// "My room at Lilibeth's", "subo a nuestro cuarto": the player counts on a room that is already theirs.
export const claimsRoom = text => {
  const t = flat(text);
  return !!t && !/[?¿]/u.test(text) && re("(?:my|our) (?:rented |paid |private )?rooms?|(?:mi|nuestr[oa]) (?:cuarto|habitacion|recamara)|(?:already )?paid (?:\\p{L}+ )?for (?:the|a|my|our) room|(?:pague|pagamos|alquile|alquilamos) (?:el|la|un|una|mi) (?:cuarto|habitacion)").test(t)
    && !re("no|never|not|don'?t|nunca|if|si|tomorrow|manana|leave|dejo|salgo").test(t);
};

// Going to it now, or insisting that it was paid. "I left my hat in my room" is neither.
export const goesToRoom = text => claimsRoom(text) && re("(?:go|goes|going|head|return|walk|get) (?:\\p{L}+ ){0,2}to|paid|voy|vamos|subo|subimos|vuelvo|volvemos|regreso|regresamos|llego|llegamos|pague|pagamos|alquile|alquilamos|rented|booked").test(flat(text));

// ---------------------------------------------------------------- the stranger who has no name yet
const person = (en, es, sex, words) => ({ en, es, sex, words: re(words) });
const PEOPLE = [
  person('Suitor', 'Pretendiente', 'm', 'pretendientes?|suitors?'),
  person('Sailor', 'Marinero', 'm', 'marinero|sailor|deckhand'), person('Guard', 'Guardia', null, 'guardia|guard|vigilante|watchman'),
  person('Merchant', 'Comerciante', null, 'mercader|comerciante|merchant|trader'), person('Messenger', 'Mensajero', null, 'mensajer[oa]|recader[oa]|messenger'),
  person('Old man', 'Anciano', 'm', 'anciano|viejo|old man'), person('Old woman', 'Anciana', 'f', 'anciana|vieja|old woman'),
  person('Boy', 'Niño', 'm', 'nino|chico|muchacho|chiquillo|boy|lad'), person('Girl', 'Niña', 'f', 'nina|chica|muchacha|chiquilla|girl|lass'),
  person('Stranger', 'Desconocido', null, 'desconocid[oa]|extran[oa]|foraster[oa]|encapuchad[oa]|stranger|hooded figure|figura'),
  person('Woman', 'Mujer', 'f', 'mujer|senora|dama|woman|lady'), person('Man', 'Hombre', 'm', 'hombre|tipo|sujeto|senor|caballero|man|fellow|guy|gentleman'),
];
const GENERAL = new Set(['Man', 'Woman', 'Stranger']);
const same = (a, b) => a === b || (GENERAL.has(a.en) || GENERAL.has(b.en)) && (!a.sex || !b.sex || a.sex === b.sex) && !['Boy', 'Girl'].includes(a.en) && !['Boy', 'Girl'].includes(b.en);
const kindsIn = s => PEOPLE.filter(p => p.words.test(fold(s)));
const THE = "(?:al|del|el|la|ese|esa|este|esta|aquel|aquella|the|that|this)";
const HIM = re("(?:con|hacia|a|ante|frente a|delante de) el|(?:to|with|at|toward|towards|before|facing|in front of|stop|confront|ask|tell) him", 'u');
const HER = re("(?:con|hacia|a|ante|frente a|delante de) ella|(?:to|with|at|toward|towards|before|facing|in front of|stop|confront|ask|tell) her(?= *(?:$|[.,;:]|and|what|who|why))", 'u');
const accents = s => String(s).normalize('NFC').replace(/(?<![\p{L}])él(?![\p{L}])/giu, 'el_').normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();

// Which stranger the player's line turns to: a kind of person said with "the", or "him" when only one was told of.
export function strangerCalled(text) {
  const t = fold(text), out = PEOPLE.filter(p => new RegExp(`${B}${THE} (?:[\\p{L}]+ )?${p.words.source}(?! (?:de|of) (?:mi|tu|su|la|my|the|your|his|her)${L})`, 'u').test(t));
  const kind = out.find(p => !GENERAL.has(p.en)) || out[0];
  if (kind) return { kind };
  const plain = accents(text).replace(/(?<![\p{L}])el(?!_)/gu, 'the').replace(/el_/gu, 'el');
  return HIM.test(plain) ? { pronoun: 'm' } : HER.test(plain) ? { pronoun: 'f' } : null;
}
// The same stranger in what was told, newest first, with the sentence that brought them in.
export function strangerTold(call, replies, { known = [] } = {}) {
  for (const reply of [...replies].reverse()) {
    const parts = String(reply).split(/(?<=[.!?…”"»])\s+|\n+/u).filter(s => s.trim());
    const hits = parts.flatMap(s => {
      if (known.some(n => re(fold(n).split(' ')[0]).test(fold(s)) && new RegExp(`${B}${fold(n).split(' ')[0]}(?: [\\p{L}'’-]+)?,? (?:es |is |the |a |el |la |un |una )`, 'u').test(fold(s)))) return [];
      return kindsIn(s).filter(k => call.kind ? same(call.kind, k) : k.sex === call.pronoun || !k.sex).map(kind => ({ kind, line: s.trim() }));
    });
    if (hits.length) {
      const kinds = [...new Set(hits.map(h => h.kind))], exact = kinds.filter(k => !GENERAL.has(k.en));
      if (exact.length > 1 && !call.kind) return null;
      // "The man" they already know to be a suitor keeps the word the player uses.
      const kind = call.kind || exact[0] || kinds[0];
      return { name: { en: kind.en, es: kind.es }, line: hits[0].line.replace(/\s+/gu, ' ').slice(0, 180) };
    }
    if (call.pronoun) return null;
  }
  return null;
}
export const strangerWord = (call, lang) => call.kind ? call.kind[lang].toLowerCase() : null;
