// Agreements paid by the day: lodging, meals with it, hired mounts and hired hands.
//
// The player bargains in ordinary words. This module reads those words, prices them from the public Atlas,
// and says which stage the deal is in:  quote -> (haggle) -> pay -> settled.  The engine commits the result.
// Nothing here calls a model, moves a coin or changes a save: it returns a plan the engine applies whole or not at all.
import { fold, coinSpans } from './continuity.mjs';

export const DAY = 1440, CYCLE = 10, MONTH = 36, MAX_DAYS = 60, DEAL_TURNS = 8, SETTLED_TURNS = 4;
export const MEALS = Object.freeze(['breakfast', 'lunch', 'dinner']);
export const MEAL_NAMES = Object.freeze({ breakfast: { en: 'breakfast', es: 'desayuno' }, lunch: { en: 'lunch', es: 'almuerzo' }, dinner: { en: 'dinner', es: 'cena' } });
export const MEAL_HOURS = Object.freeze({ breakfast: [300, 720], lunch: [660, 1020], dinner: [1020, 1380] });
const both = v => [v?.en, v?.es].filter(Boolean);

// ---------------------------------------------------------------- reading the player's words
const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veinticinco: 25, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60 };
const N = `(\\d{1,4}|${Object.keys(NUM).sort((a, b) => b.length - a.length).join('|')})`;
const COUNT = new RegExp(`(?<![\\p{L}\\p{N}.,])${N}\\s+(?:(?:mas|more|whole|full|extra|additional|another|proxim[oa]s|siguientes|next|enter[oa]s?|complet[oa]s?)\\s+)?(dias?|noches?|days?|nights?|jornadas?|ciclos?|cycles?|mes|meses|months?|semanas?|weeks?)(?![\\p{L}])`, 'gu');
const COIN_BEFORE = /\b(?:bits?|olas?|tides?|mareas?|anchors?|anclas?|orsal(?:e?s)?)\s*$/u;

const AGAIN = /\b(?:(?:otra|una segunda) noche|(?:la|una) noche (?:adicional|extra|mas|siguiente)|noche adicional|another night|(?:the|an) (?:extra|additional) night|one more night)\b/u;
// A stay in days. A jornada, like the Cycle, is ten days in Kalvatar; the islands have no seven-day week, so
// "a week" is never priced by guesswork: the keeper asks which one is meant.
export function dealDays(text) {
  const t = fold(text);
  for (const m of t.matchAll(COUNT)) {
    if (/^(?:a|an)$/.test(m[1]) && COIN_BEFORE.test(t.slice(0, m.index))) continue; // "5 Bits a day" is a rate
    if (/^\s*(?:de trabajo|laboral|of work|ago)\b/u.test(t.slice(m.index + m[0].length)) || /\bhace\s*$/u.test(t.slice(0, m.index))) continue;
    const n = /^\d/.test(m[1]) ? Number(m[1]) : NUM[m[1]];
    if (/^(?:semana|week)/.test(m[2])) return { days: null, week: true };
    const half = /^\s+(?:y media|and a half)\b/u.test(t.slice(m.index + m[0].length)) ? 0.5 : 0;
    const unit = /^(?:jornada|ciclo|cycle)/.test(m[2]) ? CYCLE : /^(?:mes|month)/.test(m[2]) ? MONTH : 1;
    return { days: Math.round((n + (unit > 1 ? half : 0)) * unit), ...(unit === CYCLE ? { cycles: n } : {}) };
  }
  // "La noche adicional", "another night": one more, without a number.
  if (AGAIN.test(t)) return { days: 1, again: true };
  if (/\b(?:esta noche|por hoy|tonight|for the night|por la noche|por una noche)\b/u.test(t)) return { days: 1, tonight: true };
  return { days: null };
}

const MEAL_WORDS = { breakfast: '(?:desayunos?|breakfasts?)', lunch: '(?:almuerzos?|lunch(?:es)?|comidas? de(?:l)? mediodia|midday meals?)', dinner: '(?:cenas?|dinners?|suppers?|evening meals?)' };
const FULL_BOARD = /\b(?:pension completa|todas las comidas|(?:las )?tres comidas|full board|all (?:the |my |our )?meals|three meals|every meal|con (?:las )?comidas|with meals|meals included|comidas incluidas)\b/u;
export function dealMeals(text) {
  const t = fold(text), add = [], drop = [];
  for (const k of MEALS) {
    const w = MEAL_WORDS[k];
    if (!new RegExp(`\\b${w}\\b`, 'u').test(t)) continue;
    (new RegExp(`\\b(?:sin|without|no|skip|quita|quitame|drop)\\s+(?:(?:el|los|la|las|the|any)\\s+)?${w}\\b`, 'u').test(t) ? drop : add).push(k);
  }
  if (FULL_BOARD.test(t)) for (const k of MEALS) if (!add.includes(k) && !drop.includes(k)) add.push(k);
  return { add, drop };
}

// "Dos desayunos": how many plates, when the player counts them.
export function dealServings(text) {
  const t = fold(text), out = {};
  for (const k of MEALS) {
    const m = t.match(new RegExp(`(?<![\\p{L}\\p{N}])${N} (?:porciones (?:de la |del? )|servings of )?(?:(?:buen(?:os|as)?|good|hot) )?${MEAL_WORDS[k]}(?![\\p{L}])`, 'u'));
    if (m && !/^(?:a|an|un|una)$/u.test(m[1])) { const n = /^\d/.test(m[1]) ? Number(m[1]) : NUM[m[1]]; if (n >= 1 && n <= 60) out[k] = n; }
  }
  return out;
}
// A hot bath in the room, and buckets of water beyond the first filling.
const BATH = new RegExp(`(?:(?<![\\p{L}\\p{N}])${N} |\\b(?:el|los|al|del|nuestro|mi|the|our|my|hot) )?\\b(?:ban[oa]s?|tinas?|baths?|bathtubs?|tubs?)\\b(?! (?:de|of) (?:sangre|arena|sol|multitudes|sand|blood))`, 'u');
const NO_BATH = /\b(?:sin|no|without|skip|quita|quitame|drop|cancel\w*) (?:(?:el|la|the|un|una|a) )?(?:hot )?(?:ban[oa]s?|tina|baths?|tub)\b|\b(?:al|voy al|ir al|to the) (?:bano|bathroom)\b(?! caliente)/u;
const BUCKETS = new RegExp(`(?:(?<![\\p{L}\\p{N}])${N} )?(?:(?:extra|more|additional) )?(?:cub(?:os|o|etas?)|baldes?|buckets?|pails?)(?![\\p{L}])`, 'u');
export function dealExtras(text) {
  const t = fold(text), out = {}, count = m => m[1] ? (/^\d/.test(m[1]) ? Number(m[1]) : NUM[m[1]]) : null;
  if (NO_BATH.test(t)) return { none: true };
  const bath = t.match(BATH); if (!bath) return out;
  out.bath = Math.max(1, Math.min(EXTRA_MAX, count(bath) || 1));
  const water = t.match(BUCKETS); if (water) out.bucket = Math.max(1, Math.min(EXTRA_MAX, count(water) || (/s$/u.test(water[0]) ? 2 : 1)));
  return out;
}
const EXTRA_MAX = 12;
export const extrasBits = (x, rates) => (x?.bath || 0) * rates.bath + Math.ceil((x?.bucket || 0) / 2) * rates.water;
export function extrasText(x, lang) {
  if (!x?.bath) return '';
  const es = lang === 'es', n = x.bath, w = x.bucket || 0;
  return (es ? (n > 1 ? n + ' baños calientes' : 'un baño caliente') : (n > 1 ? n + ' hot baths' : 'a hot bath')) + (w ? (es ? ' con ' + w + (w > 1 ? ' cubos extra' : ' cubo extra') : ' with ' + w + (w > 1 ? ' extra buckets' : ' extra bucket')) : '');
}

const LODGING = /\b(?:habitacion(?:es)?|cuartos?|alojamiento|hospedaje|hosped\w+|aloj\w+|estancia|estadia|posada|pieza|rooms?|lodgings?|stay(?:ing)?|inn|bed|cama|noches?|nights?|quedar(?:me|nos)|me quedo|nos quedamos)\b/u;
const PAY = /\b(?:cobr(?:a|e|ame|anos|ate|alo|alos|alas|eme|enos|ese|es|as)|toma|tome|tomad|ten(?= (?:un|una|esto|estas|estos|este|esta|tu|el|la|mi|\d))|tenga|aqui (?:tienes|tiene|esta|van?)|ahi (?:tienes|tiene|van?)|(?:te|le|os|se l[oa]s?) (?:pago|pagare|pagamos|entrego|doy|dejo)|pago|pagare|pagamos|pagaremos|(?:quiero|queremos|quisiera|voy a|vamos a|prefiero|preferiria|me gustaria|deseo|necesito) (?:pagar|reservar|alquilar|rentar|contratar)(?:te|le|lo|la|los|las|me|nos)?|reserva(?:me|nos|la|lo|las|los)?|reservo|reservamos|reserve(?:me|nos)?|apunta(?:me|nos)|anota(?:me|nos)|alquilo|alquilamos|rento|contrato|contratamos|me quedo|nos quedamos|(?<!\b(?:of|in|no|the|a) )charge|take (?=(?:this|these|an?|one|my|the|\d))|here (?:you go|you are|is|are)|here's|there you go|(?:i|we)(?:'ll| will|'d like to| would like to| want to| am going to|'m going to)? (?:pay|book|rent|reserve|hire|stay|take the room)|book (?:me|us|it|the)|put (?:me|us) down|reserve (?:me|us|it|the))\b/u;
const ACCEPT = /\b(?:acepto|aceptamos|trato(?: hecho)?|de acuerdo|hecho|me parece (?:bien|justo|perfecto|razonable)|vale|perfecto|cerramos|cerrado|adelante|deal|agreed|done|accepted|(?:i|we) accept|sounds (?:good|fair)|fair enough|go ahead|very well|muy bien)\b/u;
const YES = /^(?:si|yes|claro|ok|okay|sure|por supuesto|aye|yep|dale|bueno)\b/u;
const POLITE = /\b(?:(?:me|nos) cobras|(?:puedes|podrias|quieres|puede|podria) (?:cobrar(?:me|nos)?|(?:me|nos) cobrar)|(?:can|could|would|will) you charge (?:me|us)|(?:can|could) (?:i|we) pay)\b/u;
const ASKING = /\b(?:cuanto|cuanta|que precio|how much|what (?:would|does|do|is|will)|price|precio|costaria|cuesta)\b/u;
const LESS = /\b(?:descuent\w*|descont\w*|rebaj\w*|discounts?|knock|(?:something|anything|a bit|a little) off|off the (?:price|bill|total|room)|lower (?:the|your) price|baj(?:a|as|ar|arias|ame|arme) (?:un poco )?(?:el|de|tu|su)? ?(?:precio|total)?|mas barato|cheaper|(?:better|best|good) (?:price|rate|deal)|(?:mejor|buen) precio|(?:haces|harias|hacer(?:me|nos)?) (?:un )?precio|trato especial|special (?:price|rate))\b/u;
const OFFER = /\b(?:ofrezco|ofrecemos|offer|que tal|how about|what about|aceptas|aceptarias|aceptaria|would you (?:take|accept)|(?:me |nos )?(?:lo |la |todo )?dej(?:as|arias|a) (?:todo )?(?:en|por)|let (?:me|us) have it for|(?:te|le) doy|(?:te|le) pago|i(?:'ll| will)? (?:give|pay)(?: you)?)\b/u;
const HANDS = /\b(?:toma|tome|ten|tenga|aqui (?:tienes|tiene|esta|van?)|ahi (?:tienes|tiene|van?)|(?:te|le) (?:doy|entrego|dejo)|entrego|pongo|saco|pag(?:o|ar|are) con|take|here's|here (?:is|are|you go|you are)|(?:i|we) (?:give|hand|put|place|lay|set)|pay (?:you )?with)\b/u;
const REST = /\b(?:cambio|vuelto|vueltas|resto|diferencia|lo que sobre|change|rest|difference|remainder)\b/u;
const KEEP = /\b(?:quedate|quedese|quedatelo|quedeselo|quedatela|quedense|guarda|guardate|guarde|guardese|guardatelo|keep|tuyo|suyo|tuya|suya|para (?:ti|usted)|propina|yours|tip)\b/u;
const WISH = /\b(?:quier\w+|quisier\w+|necesit\w+|busc\w+|quedar(?:me|nos)?|quedarme|alojar\w*|hosped\w*|reserv\w*|alquil\w*|rent\w*|habitacion|cuarto|que sean|serian|mejor|por favor|please|want|need|would like|i'd like|stay(?:ing)? (?:here|for|with)|staying|looking for|make it|book|room|hire)\b/u;
const PAST = /\b(?:llev[oa]|llevamos|he|hemos|pase|pasamos|estuve|desde hace|tras|despues de|sin dormir|en el mar|sale en|zarpa en|i have|i've|we've|we have|after|since|spent|at sea|sails in|leaves in|been)\b/u;
const PARTIAL = /\b(?:mitad|una parte|parte ahora|por partes|a plazos|en cuotas|un adelanto|deposito|half|part of it|part now|in parts|installments?|down payment|deposit)\b/u;
const CANCEL = /\b(?:olvidalo|olvidelo|mejor no|dejalo (?:asi|estar)|ya no (?:lo |la )?quiero|cancela(?:lo|r)?|never ?mind|forget it|cancel (?:it|that|the))\b/u;
const MORE = /\b(?:mas|otr[oa]s?|adicional(?:es)?|extra|extiend\w+|extender|alarg\w+|prolong\w+|renov\w+|renuev\w+|more|another|additional|extend|longer|renew)\b/u;
const US = /\b(?:nosotr[oa]s|(?:para|for) (?:ambos|ambas|todos|todas|los (?:dos|tres|cuatro)|las (?:dos|tres|cuatro)|both|both of us|the (?:two|three|four) of us|us|all of us|mis? \p{L}+|my (?:companions?|friends?|party|group))|(?:nuestr[oa]s?|our) (?:habitacion|cuarto|estancia|comidas|room|stay|meals)|mis? (?:acompanantes?|companer[oa]s?|amig[oa]s?|grupo)|my (?:companions?|friends?|party|group)|cobranos|nos quedamos|charge us|book us)\b/u;

export const HIRES = Object.freeze({
  horse: /\b(?:caballos?|montura|horses?|mount)\b/u, cart: /\b(?:carretas?|carretons?|saurian.?carts?|carts?|wagons?)\b/u,
  guide: /\b(?:guias?|guides?|guiarme|guiarnos|guiando(?:me|nos)|guiding)\b/u, porter: /\b(?:porteador(?:a|es)?|cargador(?:a|es)?|mozos? de carga|porters?)\b/u,
  helper: /\b(?:ayudantes?|peon(?:es)?|helpers?|farmhands?|unskilled hands?)\b/u, skilled: /\b(?:oficial(?:es)?|journeym[ae]n|skilled hands?|cociner[oa]s?|cooks?|tripulantes?|deckhands?|cocher[oa]s?|drivers?)\b/u,
});
const PEOPLE = new Set(['guide', 'porter', 'helper', 'skilled']);
const SERVICE_AS = { guide: 'guide', porter: 'porter', helper: 'helper', sailor: 'skilled', cook: 'skilled', driver: 'skilled' };

const clausesOf = raw => (String(raw || '').replace(/["“”«»]/gu, ' ').match(/[^.!?¡¿;\n*]+[.!?]?/gu) || []).map(s => s.trim()).filter(s => /\p{L}/u.test(s));

// Everything a line says about a deal, or null when it says nothing about one.
export function readDeal(raw, { judge = () => null } = {}) {
  const text = String(raw || '').replace(/["“”«»]/gu, ' '), t = fold(text).replace(/[*_]/gu, ' ').replace(/\s+/gu, ' ').trim();
  if (!t || t.length > 500) return null;
  const clauses = clausesOf(raw), stay = dealDays(t), meals = dealMeals(t), extras = dealExtras(t);
  // A clause pays only when it is a plain act: not a question, a refusal, a maybe or a plan for later. Asking the
  // keeper to please charge a stated stay is itself the request.
  const acts = clauses.map(c => {
    const f = fold(c), why = judge(c), asked = why === 'question' || /\?\s*$/u.test(c);
    if (asked) return POLITE.test(f) && !ASKING.test(f) && !LESS.test(f) && !/\b(?:si|if)\b/u.test(f.replace(/^si[, ]/u, '')) ? 'pay' : null;
    if (why) return null;
    return PAY.test(f) ? 'pay' : ACCEPT.test(f) ? 'accept' : YES.test(f) ? 'yes' : null;
  });
  const spans = coinSpans(t), out = { text: t, ...stay, meals, servings: dealServings(t), extras, lodging: LODGING.test(t), us: US.test(t), more: MORE.test(t), cancel: CANCEL.test(t),
    act: acts.includes('pay') ? 'pay' : acts.includes('accept') ? 'accept' : acts.includes('yes') ? 'yes' : null,
    asks: ASKING.test(t), wants: WISH.test(t) && !PAST.test(t), partial: PARTIAL.test(t), keep: REST.test(t) && KEEP.test(t), hire: Object.keys(HIRES).find(k => HIRES[k].test(t)) || null,
    given: null, tip: null, less: null, offer: null, amount: null };
  // Each stated amount means one thing: a tip, a discount asked for, coins handed over, or a price offered.
  for (const s of spans) {
    const before = t.slice(Math.max(0, s.start - 34), s.start), after = t.slice(s.end, s.end + 30);
    if (/^\s*(?:per|a|al|cada|por|each|la|el)\s+(?:night|day|noche|dia)\b/u.test(after)) { out.rate = s.bits; continue; }
    if (out.tip == null && (/^\s*(?:(?:mas|extra)\s+)?(?:de|como|as|for|in)\s+(?:a |una |la |the )?(?:propina|tip|gratuity)\b|^\s+tip\b/u.test(after) || /\b(?:propina|tip|gratuity)(?: extra)?(?: de| of| para \p{L}+ de| (?:him|her|you|them|the \p{L}+))?\s*:?\s*$/u.test(before))) { out.tip = s.bits; continue; }
    if (out.less == null && (/^\s*(?:de (?:descuento|rebaja)|menos|off|less|discount)\b/u.test(after) || LESS.test(before))) { out.less = s.bits; continue; }
    if (out.amount == null) { out.amount = s.bits; out.given = HANDS.test(before) || HANDS.test(t.slice(0, s.start)) && out.keep ? s.bits : null; }
  }
  const pct = t.match(/(\d{1,2})\s*(?:%|por ciento|percent)/u);
  if (out.less == null && pct && LESS.test(t)) out.percent = Math.min(90, Number(pct[1]));
  out.wantsLess = out.less != null || out.percent != null || LESS.test(t);
  out.offers = out.amount != null && !out.keep && OFFER.test(t);
  out.extra = /\b(?:un|una|algo|a|some|little) ?(?:poco )?(?:extra|adicional|more|mas)\b/u.test(t) && meals.add.length > 0;
  const said = out.days || extras.bath || out.week || meals.add.length || meals.drop.length || out.act || out.tip || out.given || out.wantsLess || out.offers || out.keep || out.hire || out.cancel || out.asks;
  return said ? out : null;
}

// PAY also recognizes lodging phrases such as "put me down" and "me
// quedo". Those cannot authorize wages. Bind the role, amount of time
// and payment to the same actionable clause, not a different sentence.
export function authorizesWages(raw, kind, days, judge) {
  if (!PEOPLE.has(kind)) return false;
  return clausesOf(raw).some(c => {
    const part = readDeal(c, { judge });
    if (part?.act !== 'pay' || part.days !== days || part.asks || (part.hire && part.hire !== kind)) return false;
    const hire = /\b(?:te contrato|contratamos|contrato (?:a|al|un|una)|contratarte|contratar (?:a|al|un|una)|(?:i|we)(?:'ll| will| want to| would like to)? hire)\b/u;
    const wage = /\b(?:pago|pagamos|pagare|pagar(?:te|le)?|cobrame|cobrate|cobranos|pay|charge (?:me|us))\b/u;
    return (hire.test(part.text) && (part.hire === kind || /\b(?:te contrato|contratarte|hire you)\b/u.test(part.text))) || (part.hire === kind && wage.test(part.text) && !/\b(?:me pagan|me pagaran|el pago|mi pago|pago por adelantado para mi|pay me|my pay)\b/u.test(part.text));
  });
}

// Is the whole line business (gestures and courtesies aside)? Then the engine can answer it alone. If the
// player also asks or tells something else, the narrator gives the reply around the committed facts.
const BUSINESS = [PAY, ACCEPT, LESS, OFFER, HANDS, KEEP, REST, LODGING, ASKING, FULL_BOARD, CANCEL];
const COURTESY = /^(?:[\p{L}'-]+ ?){1,3}$/u;
export function onlyBusiness(raw) {
  const spoken = String(raw || '').replace(/\*[^*]*\*/gu, ' ');
  return clausesOf(spoken).every(c => {
    const f = fold(c).replace(/[.!?,]+/gu, ' ').trim();
    return COURTESY.test(f) || dealExtras(f).bath || BUSINESS.some(r => r.test(f)) || YES.test(f) || dealDays(f).days || dealMeals(f).add.length || coinSpans(f).length;
  });
}

// ---------------------------------------------------------------- prices, all from the public Atlas
export function dealRates(world, placeId) {
  const list = world.lore.economy.priceList, low = re => { const r = list.find(x => re.test(x.item.en)); return r?.bits?.[0]?.[0] ?? null; };
  const region = world.regionOf(placeId), room = world.privateRoomAt(placeId);
  return {
    lodging: room?.price ?? null,
    meal: low(/^A common-table meal/i),
    // House prices of this game, not Atlas canon: the Atlas publishes none for a bath. It costs what a common-table
    // meal does; water is a Bit for two buckets, which the Atlas does say.
    bath: low(/^A common-table meal/i) || 3, water: 1,
    horse: region === 'northern-frontier' ? low(/^A horse hired for a day/i) : null,
    cart: region === 'southern-wilds' ? low(/^A saurian-cart and driver for a day/i) : null,
    // jobs-and-wages, "Hiring by the day": the low end of each published range; guides cost double on the ice.
    guide: region === 'icy-expanse' ? 10 : 5, porter: 5, helper: 3, skilled: 6,
  };
}
export const HIRE_NAMES = Object.freeze({ lodging: { en: 'private room', es: 'cuarto privado' }, horse: { en: 'horse for hire', es: 'caballo de alquiler' }, cart: { en: 'saurian-cart and driver', es: 'carreta de saurio con conductor' },
  guide: { en: 'guide', es: 'guía' }, porter: { en: 'porter', es: 'mozo de carga' }, helper: { en: 'helper', es: 'ayudante' }, skilled: { en: 'skilled hand', es: 'oficial' } });

export function priceDeal(d, rates) {
  const people = 1 + (d.guests?.length || 0), charged = d.meals.filter(m => !(d.gift || []).includes(m));
  const room = rates[d.kind] * d.days, plates = m => d.servings?.[m] || people * d.days, extra = d.extras ? extrasBits(d.extras, rates) : 0;
  const board = charged.reduce((n, m) => n + plates(m), 0) * (rates.meal || 0);
  return { ...d, unit: rates[d.kind], per: rates.meal || 0, board, ...(extra ? { extra } : {}), base: room + board + extra };
}
export const dealTotal = d => d.base - (d.discount || 0);

// ---------------------------------------------------------------- bargaining
// Merchants are not alike. A stable, save-local temper from their id: easy, businesslike or tight.
export const temperOf = npc => npc ? ['easygoing', 'businesslike', 'tightfisted'][[...String(npc.id + (npc.name?.en || ''))].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7) % 3] : 'businesslike';
export const pastTips = npc => (npc?.memory || []).reduce((n, m) => n + Number(m.text.match(/tip of (\d+) Bits/u)?.[1] || 0), 0);

// How far a merchant can go (share of the bill) and what they give a long prepaid stay without a fuss.
export function margins(npc, days) {
  const volume = days >= 20 ? 0.15 : days >= CYCLE ? 0.1 : days >= 5 ? 0.05 : 0;
  const temper = { easygoing: 0.05, businesslike: 0, tightfisted: -0.05 }[temperOf(npc)];
  const bond = (npc?.relationship?.trust || 0) >= 3 ? 0.05 : 0, tipped = pastTips(npc) >= 5 ? 0.05 : 0;
  return { given: Math.max(0, volume - 0.03), most: Math.min(0.3, Math.max(0.05, 0.1 + volume + temper + bond + tipped)) };
}
export function bargain(npc, days, base, ask) {
  const m = margins(npc, days), given = Math.floor(base * m.given), most = Math.max(1, Math.floor(base * m.most));
  const want = ask == null ? Math.max(1, Math.ceil(most * 0.6)) : ask;
  if (want <= given) return { granted: want };
  if (want > most * 3) return { absurd: true, most };
  let step = want <= most * 0.6 ? 0 : want <= most ? 1 : want <= most * 1.6 ? 2 : 3;
  if (((npc?.relationship?.trust || 0) >= 3 || pastTips(npc) >= 5) && step > 0) step--;
  return { dc: [10, 13, 16, 19][step], win: Math.min(want, most), given };
}

// ---------------------------------------------------------------- what is stored
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const mealList = v => Array.isArray(v) && v.length <= 3 && new Set(v).size === v.length && v.every(m => MEALS.includes(m));
const people = (v, state) => Array.isArray(v) && v.length <= 6 && new Set(v).size === v.length && v.every(id => typeof id === 'string' && state.npcs[id]);
const goodExtras = x => x && typeof x === 'object' && Object.keys(x).every(k => ['bath', 'bucket'].includes(k) && isInt(x[k], 1, 12)) && x.bath >= 1;
const goodServings = x => x && typeof x === 'object' && Object.keys(x).every(k => MEALS.includes(k) && isInt(x[k], 1, 60));
// The same bill, word for word in what it buys.
export const billKey = d => [d.kind, d.addon ? 0 : d.days, d.meals.join('+'), JSON.stringify(d.servings || {}), JSON.stringify(d.extras || {}), d.guests.length].join('|').slice(0, 160);
export function validateDeals(state, world, LIMITS, fail) {
  const r = state.lodging;
  if (r) {
    if (r.nights != null && !isInt(r.nights, 1, 400)) fail('lodging nights');
    if (r.meals != null && !(typeof r.meals === 'object' && Object.keys(r.meals).every(k => MEALS.includes(k) && isInt(r.meals[k], 0, 400)))) fail('lodging meals');
    if (r.mealDay != null && !(isInt(r.mealDay.day, 1, 1e6) && mealList(r.mealDay.taken))) fail('lodging meal day');
    if (r.guests != null && !people(r.guests, state)) fail('lodging guests');
  }
  if (state.services != null) {
    if (!Array.isArray(state.services) || state.services.length > 12) fail('services');
    for (const s of state.services) if (!s || typeof s.id !== 'string' || !Object.hasOwn(HIRE_NAMES, s.kind) || !world.isPlace(s.placeId) || !isInt(s.days, 1, 400) || !isInt(s.paidBits, 1, LIMITS.bits) || !isInt(s.startAt, 0, LIMITS.elapsedMinutes) || s.expiresAt !== s.startAt + s.days * DAY || (s.npc != null && !state.npcs[s.npc])) fail('service');
  }
  const d = state.history?.deal;
  if (d != null && (!isInt(d.turn, 1, state.history.turns) || !world.isPlace(d.placeId) || !Object.hasOwn(HIRE_NAMES, d.kind) || !isInt(d.days, 1, MAX_DAYS) || !mealList(d.meals) || !people(d.guests, state) || !isInt(d.base, 1, LIMITS.bits) || !isInt(d.discount || 0, 0, d.base - 1) || (d.npc != null && !state.npcs[d.npc]))) fail('deal');
  if (d != null && (d.extras != null && !goodExtras(d.extras) || d.servings != null && !goodServings(d.servings))) fail('deal extras');
  const s = state.history?.settled;
  if (s != null && s.key != null && (typeof s.key !== 'string' || s.key.length > 160)) fail('settled key');
  if (s != null && (!isInt(s.turn, 1, state.history.turns) || !isInt(s.total, 1, LIMITS.bits) || !world.isPlace(s.placeId) || !Object.hasOwn(HIRE_NAMES, s.kind) || !isInt(s.days, 1, MAX_DAYS))) fail('settled deal');
}
export const activeServices = state => (state.services || []).filter(s => state.time.elapsedMinutes < s.expiresAt);
export const nightsLeft = (r, now) => Math.max(0, Math.ceil((r.expiresAt - now) / DAY));

// Applied by the engine in the same transition that debits the purse. Never on its own.
export function settleDeal(state, d, { turn, total }) {
  const now = state.time.elapsedMinutes, loc = state.location;
  if (d.kind === 'lodging') {
    const old = state.lodging && now < state.lodging.expiresAt && state.lodging.placeId === loc.placeId && (state.lodging.siteId ?? null) === (loc.siteId ?? null) ? state.lodging : null;
    const r = old || { placeId: loc.placeId, siteId: loc.siteId ?? null, paidBits: 0, startAt: now, expiresAt: now, nights: 0, inside: false, guestId: null, invitedId: null, ...(d.innId ? { innId: d.innId } : {}) };
    // A bath alone books nothing: without a room there is nothing to keep.
    const nothing = d.addon && !d.meals.length;
    // "Add lunches" to nights already paid buys meals, not more nights.
    r.nights = (old ? old.nights || 1 : 0) + (d.addon ? 0 : d.days);
    r.expiresAt = r.startAt + r.nights * DAY;
    r.paidBits += total;
    const meals = { ...(r.meals || {}) };
    for (const m of d.meals) meals[m] = (meals[m] || 0) + (d.servings?.[m] ? Math.ceil(d.servings[m] / (1 + d.guests.length)) : d.days);
    if (Object.keys(meals).length) r.meals = meals;
    r.guests = [...new Set([...(r.guests || []), ...d.guests])];
    if (!nothing || old) state.lodging = r;
  } else {
    const same = (state.services || []).find(s => s.kind === d.kind && (s.npc || null) === (d.target || null) && s.placeId === loc.placeId && now < s.expiresAt);
    if (same) { same.days += d.days; same.expiresAt += d.days * DAY; same.paidBits += total; }
    else state.services = [...activeServices(state), { id: 'service:' + turn, kind: d.kind, npc: d.target || null, placeId: loc.placeId, siteId: loc.siteId ?? null, startAt: now, days: d.days, expiresAt: now + d.days * DAY, paidBits: total }].slice(-12);
    if (d.target && state.npcs[d.target]?.service) state.npcs[d.target].service.paid = true;
  }
  delete state.history.deal;
  state.history.settled = { turn, npc: d.npc || null, kind: d.kind, days: d.days, total, placeId: loc.placeId, siteId: loc.siteId ?? null, key: billKey(d) };
}

// ---------------------------------------------------------------- words for the player, both languages
const list = (xs, lang) => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + (lang === 'es' ? ' y ' : ' and ') + xs.at(-1);
export const daysText = (n, kind, lang) => { const night = kind === 'lodging', es = lang === 'es'; return n + ' ' + (es ? (night ? (n === 1 ? 'noche' : 'noches') : (n === 1 ? 'día' : 'días')) : (night ? (n === 1 ? 'night' : 'nights') : (n === 1 ? 'day' : 'days'))) + (n === CYCLE ? (es ? ' (una jornada)' : ' (a full Cycle)') : ''); };
export const mealText = (meals, lang) => list(MEALS.filter(m => meals.includes(m)).map(m => MEAL_NAMES[m][lang]), lang);
const PLATES = { breakfast: ['breakfasts', 'desayunos'], lunch: ['lunches', 'almuerzos'], dinner: ['dinners', 'cenas'] };
export const boardText = (d, lang) => list(MEALS.filter(m => d.meals.includes(m)).map(m => d.servings?.[m] > 1 ? d.servings[m] + ' ' + PLATES[m][lang === 'es' ? 1 : 0] : MEAL_NAMES[m][lang]), lang);
export function termsText(d, money, npcs, lang) {
  const es = lang === 'es', who = d.guests.map(id => npcs[id]?.name?.[lang] || npcs[id]?.name?.en).filter(Boolean);
  const extra = extrasText(d.extras, lang);
  if (d.addon && !d.meals.length) return extra + (d.discount ? (es ? ', con ' + money(d.discount, lang) + ' de rebaja' : ', with ' + money(d.discount, lang) + ' off') : '');
  const what = d.addon ? boardText(d, lang) + (d.servings && Object.keys(d.servings).length ? '' : (es ? ' por ' : ' for ') + daysText(d.days, d.kind, lang))
    : HIRE_NAMES[d.kind][lang] + (es ? ' por ' : ' for ') + daysText(d.days, d.kind, lang) + (d.meals.length ? (es ? ', con ' : ', with ') + boardText(d, lang) : '');
  return what + (extra ? (es ? ', más ' : ', plus ') + extra : '') + (who.length ? (es ? ', para ti y ' : ', for you and ') + list(who, lang) : '') + (d.discount ? (es ? ', con ' + money(d.discount, lang) + ' de rebaja' : ', with ' + money(d.discount, lang) + ' off') : '');
}

// ---------------------------------------------------------------- keeping the story from reopening a closed bill
const DUN_WORDS = /\b(?:pag(?:o|a|ar|as|aras|arme|arle|arlo)|cobr\w+|abon\w+|adelant\w+|monedas?|precio|cuesta|serian?|deposito|pay|payment|charge|coins?|price|cost|settle|deposit|upfront|in advance)\b/u;
const CLAIMS = /\b(?:(?:le|les) (?:entregas|pagas|das)\b.{0,30}\b(?:olas?|mareas?|anclas?|orsal(?:es)?|monedas?|bits?|tides?|anchors?)|(?:toma|acepta|recibe|guarda|recoge|se guarda) (?:tu|la|las|tus|el) (?:ancla|marea|orsal|moneda|monedas|pago|olas|mareas|anclas)|you (?:pay|hand|give) (?:him|her|them)\b.{0,30}\b(?:bits?|tides?|anchors?|orsals?|coins?)|(?:takes|accepts|pockets|receives|collects) (?:your|the) (?:coins?|anchors?|tides?|orsals?|bits?|payment|money))\b/u;
export const claimsPayment = text => CLAIMS.test(fold(text));
const asksAgain = s => /[?¿]/u.test(s) && DUN_WORDS.test(fold(s)) || /\b(?:cuando pagues|una vez que pagues|falta (?:el|tu) pago|aun (?:no|me) (?:has pagado|debes)|once you(?:'ve)? pa(?:y|id)|you still owe|payment is (?:still )?(?:due|pending))\b/u.test(fold(s));
// Drops whole sentences that ask for settled money again. Quotes stay paired and in order, so speech attribution holds.
export function withoutDunning(narration, drop = asksAgain) {
  let removed = false;
  const trim = s => { const parts = s.match(/[^.!?…]+(?:[.!?…]+|$)/gu) || [s], keep = parts.filter(p => !drop(p)); if (keep.length === parts.length || !keep.join('').trim()) return s; removed = true; return keep.join('').trim(); };
  const text = String(narration || '').split(/("[^"\r\n]+"|“[^”\r\n]+”|«[^»\r\n]+»)/gu).map((part, i) => i % 2 ? part[0] + trim(part.slice(1, -1)) + part.at(-1) : drop === asksAgain ? part : (() => { const lead = part.match(/^\s*/u)[0], tail = part.match(/\s*$/u)[0], body = part.trim(); return body ? lead + trim(body) + tail : part; })()).join('');
  return { text, removed };
}
export const isHiredPerson = kind => PEOPLE.has(kind);
export const hireKindOf = npc => SERVICE_AS[npc?.service?.kind] || null;
export const namesIn = (t, npc) => both(npc.name).some(n => { const f = fold(n), first = f.split(/\s+/)[0]; return f.length > 2 && t.includes(f) || first.length > 2 && new RegExp(`(?<![\\p{L}])${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(t); });
