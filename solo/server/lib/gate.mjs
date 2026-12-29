// The one gate between the GM's prose and the save's memory. A sentence that states a change the engine never made
// (you arrive, you pay, you are paid, you pack a thing, three days go by) is taken out BEFORE the prose is shown, read
// for people or promises, or kept for the next turn. What used to keep a loop alive was exactly that sentence: the next
// turn the GM read its own false line as fact and built on it.
//
// It only judges plain statements about the player, in the present, outside quotes. People may lie, boast, plan or
// remember; questions and conditions are nobody's facts. When unsure it lets the line stand.
//
// Finding the words is not enough: a verb and an amount in one sentence are a payment only when the verb takes that
// amount, and a moon is the sky's only when it is not in a painting. fiction.mjs decides both, for every kind of claim.
import { amountsIn, wrongHours } from './narrator/review.mjs';
import { aboutElsewhere, carriable, fold1, nfc, takesAmount } from './fiction.mjs';
import {partsInProse} from './presence.mjs';

const fold = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const NOT_NOW = {
  es: /\b(?:si|cuando|manana|(?:luego|despues)[.!…]*$|antes|hasta que|para (?:llegar|pagar|entrar)|podrias?|podrian|quieres|quieren|quisieras|recuerdas?|imaginas?|suenas?|como si|ojala|casi|no|nunca|sin|ayer|anoche|cada|sueles?)(?!\p{L})/u,
  en: /\b(?:if|when|tomorrow|later[.!…]*$|after|before|until|would|could|might|want|wants|remember|recall|imagine|dream|as if|almost|not|never|without|yesterday|last night|every|each|usually)(?!\p{L})|n['’]t\b/u,
};
const ARRIVE = {
  es: '(?:(?:por fin|al fin|finalmente|ya|y|entonces|ahora)[, ]+)*(?:llegas|has llegado|estas|te encuentras|entras|llegan|han llegado|estan|entran)(?: ya| por fin| al fin| finalmente| ahora| todos| juntos| todas| juntas)* (?:al?|en|hasta)(?: el| la| los| las)? ',
  en: '(?:(?:at last|finally|and|then|now)[, ]+)*you(?: finally| all| both| now| already| have)* (?:arrive|arrived|reach|reached|enter|are|stand|step)(?: finally| now| already| all)*(?: at| in| into| on)?(?: the)? ',
};
// Verbs that only move coins, and verbs that move anything: the second kind has to have the coins as its object.
const MOVES = {
  paid: {
    es: [[/(?<!\p{L})(?:pagas|gastas|desembolsas|abonas)(?!\p{L})/gu, true], [/(?<!\p{L})(?:entregas|das|deslizas|cuentas|pones|dejas|sueltas|lanzas)(?!\p{L})/gu, false]],
    en: [[/(?<!\p{L})you (?:\p{L}+ly |then |now |and )?(?:pay|spend)(?!\p{L})/gu, true], [/(?<!\p{L})you (?:\p{L}+ly |then |now )?(?:hand|count out|count|slide|part with|give|leave|press|push|drop|toss|place)(?!\p{L})/gu, false]],
  },
  gained: {
    es: [[/(?<!\p{L})(?:cobras|embolsas)(?!\p{L})/gu, true], [/(?<!\p{L})(?:guardas|recibes|ganas|recoges|tomas|coges|te (?:paga|pagan|entrega|entregan|da|dan|devuelve|devuelven))(?!\p{L})/gu, false], [/(?<!\p{L})te (?:pone|ponen|deja|dejan|desliza|deslizan|cuenta|cuentan|mete|meten)(?!\p{L})/gu, false, /^ (?:en|dentro de) (?:la|las|tu|tus|el)? ?(?:manos?|palmas?|bolsa|bolsillo)/u]],
    en: [[/(?<!\p{L})you (?:\p{L}+ly |then |now )?(?:pocket|earn|are paid)(?!\p{L})/gu, false], [/(?<!\p{L})you (?:\p{L}+ly |then |now )?(?:receive|collect|gain|win|put|take|pick up|are handed)(?!\p{L})|(?<!\p{L})(?:pays?|hands?|gives?) you(?!\p{L})/gu, false], [/(?<!\p{L})(?:press(?:es)?|puts?|drops?|places?|slides?|slips?|counts?|leaves?)(?!\p{L})/gu, false, /^ (?:in|into|onto) your (?:\p{L}+ )?(?:hands?|palms?|purse|pocket)/u]],
  },
};
// The coins this sentence says moved: a verb, an amount it takes, and both in the world of the story.
function coinsMoved(kind, line, lang) {
  const s = fold1(line), out = [];
  for (const [verb, money, ends] of MOVES[kind][lang]) for (const m of s.matchAll(verb)) {
    const end = m.index + m[0].length;
    // Coins of one payment are told together: "4 Mareas y 7 Olas".
    let last = null;
    for (const a of amountsIn(line)) {
      if (a.index < end) continue;
      const fits = last !== null ? /^,? ?(?:y|e|and|con|with)? ?$/u.test(s.slice(last, a.index)) : takesAmount(line, end, a.index, a.length, { money }) && (!ends || ends.test(s.slice(a.index + a.length)));
      if (!fits) { if (last !== null) break; continue; }
      if (last === null && aboutElsewhere(line, m.index, a.index + a.length - m.index)) break;
      out.push(a); last = a.index + a.length;
    }
  }
  return out.filter((a, i) => out.findIndex(b => b.index === a.index) === i);
}
const PACKED = {
  es: /\b(?:guardas|metes|te guardas|echas|colocas|pones) (?:(?:con cuidado|bien|de nuevo|tambien) )?(el|la|los|las|un|una|unos|unas|tu|tus|ese|esa|este|esta) ([^.,;]{3,60}?) (?:en|dentro de) (?:tu|la|el) (?:mochila|bolsa|zurron|morral|equipaje|inventario|alforja|bolsillo)\b/u,
  en: /\byou (?:put|stow|tuck|pack|slip|place|drop) (the|a|an|your|some|that|this) ([^.,;]{3,60}?) (?:in|into|inside) (?:your|the) (?:pack|backpack|bag|satchel|pocket|inventory|purse|pouch)\b/u,
};
const DAYS = {
  es: /\b(?:pasan|transcurren|pasa|transcurre) (?:un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|varios|varias|unos|unas|\d+) (?:dias?|semanas?|mes(?:es)?)\b|^(?:y )?(?:al dia siguiente|a la manana siguiente|(?:dos|tres|cuatro|cinco|unos|varios) dias (?:despues|mas tarde)|una semana (?:despues|mas tarde))\b/u,
  en: /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|several|some|a few|\d+) (?:days?|weeks?|months?) (?:go by|goes by|pass|passes)\b|^(?:the next (?:day|morning)|(?:two|three|four|five|a few|several) days later|a week later)\b/u,
};
// "He corregido tu bolsa", "ya quedó arreglado": the GM has no hand on the save. Only true if something did change.
const MENDED = {
  es: /\b(?:he|acabo de|ya) (?:te )?(?:corregido|corregi|corregir|arreglado|arregle|arreglar|cambiado|cambie|cambiar|ajustado|ajuste|ajustar|actualizado|actualice|actualizar|devuelto|devolvi|devolver|restaurado|restaure|restaurar|anadido|anadi|anadir|quitado|quite|quitar|separado|separe|separar)\b|\b(?:queda|quedan|quedo) (?:corregid|arreglad|actualizad|ajustad|restaurad|separad)[oa]s?\b/u,
  en: /\bi(?:['’]ve| have|['’]ll| will)?(?: just| now)? (?:corrected|fixed|changed|adjusted|updated|restored|added|removed|refunded|separated)\b|\b(?:is|are|has been|have been) (?:now )?(?:corrected|fixed|updated|restored|adjusted)\b/u,
};
const DOORS = [
  { id: 'shop:inn', es: '(?:(?:una|tu|esta) )?(?:posada|taberna|sala comun)', en: '(?:an? |your )?(?:inn|tavern|common room|taproom)' },
  { id: 'shop:clothing', es: '(?:una )?(?:tienda de ropa|sastreria)', en: '(?:an? )?(?:clothing shop|tailor[’\']?s?(?: shop)?)' },
  { id: 'shop:arms', es: '(?:una )?armeria', en: '(?:an? )?armory' },
];
const HOW_MANY = { un: 1, una: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10 };
function daysIn(s) {
  const m = /\b(\p{L}+|\d+) (dias?|days?|semanas?|weeks?|mes(?:es)?|months?)\b/u.exec(s);
  if (!m || /siguiente|the next/u.test(s)) return 1;
  return (Number(m[1]) || HOW_MANY[m[1]] || 2) * (/^(?:sem|week)/u.test(m[2]) ? 7 : /^m/u.test(m[2]) ? 28 : 1);
}
const bare = name => fold(name).replace(/^(?:the|el|la|los|las) /u, '');
const stemOf = w => w.replace(/(?:es|s)$/u, '');

// facts: { language, here:[names], elsewhere:[{id,names}], hours, minutes (this turn), dayChanged, spent, gained,
//          outdoors (no interior at all), sums (every amount the engine itself named this turn), moneyOpen (a deal is still being settled), owned:[names], placesOpen (a journey told in stages), said (player's words), changed, talk }
function judge(segment, f, lang) {
  const line = nfc(segment).replace(/^[\s*_—–-]+/u, '').trim(), s = fold1(line), real = m => Boolean(m) && !aboutElsewhere(line, m.index, m[0].length);
  if (!s || /[?¿]/u.test(segment) || NOT_NOW[lang].test(s)) {
    // "At the next morning" style openings hold their own words; everything else that is hedged stands.
    if (!s || /[?¿]/u.test(segment) || !DAYS[lang].test(s) || /\b(?:si|if|cuando|when|no|not|nunca|never|cada|every)\b/u.test(s)) return null;
  }
  // In the talk beside the story the GM may explain what things cost or pay; it may not claim to have moved anything.
  if (f.talk && !f.changed && MENDED[lang].test(s)) return { code: 'mended' };
  if (!f.placesOpen) {
    const here = f.here.map(bare);
    for (const p of f.elsewhere) for (const n of p.names.map(bare)) {
      if (n.length < 4 || here.some(h => h.includes(n) || n.includes(h))) continue;
      const re = new RegExp((lang === 'es' ? '(?:^|[,;] )' : '(?:^|[,;] |\\b)') + ARRIVE[lang] + esc(n) + '(?![\\p{L}])', 'u');
      const m = re.exec(s);
      // "El bastión de la muralla" is a wall; Bastión is a town.
      if (real(m) && (!p.proper || /^\p{Lu}/u.test(line.slice(m.index + m[0].length - n.length)))) return { code: 'place', place: p };
    }
  }
  // One night is "the next morning"; it is not three days.
  // Through a door the engine never opened. Only from the street: inside, "you enter the common room" is a step.
  if (!f.placesOpen && f.outdoors) {
    const d = DOORS.find(x => real(new RegExp((lang === 'es' ? '(?:^|[,;] )' : '(?:^|[,;] |\\b)') + ARRIVE[lang] + '(?:' + x[lang] + ')(?![\\p{L}])', 'u').exec(s)));
    if (d) return { code: 'place', place: { id: d.id } };
  }
  const count = real(DAYS[lang].exec(s)) && daysIn(s);
  if (count && (count > 1 ? f.minutes < count * 1440 - 720 : f.minutes < 720 && !f.dayChanged)) return { code: 'days' };
  if (!f.moneyOpen && !f.talk) {
    // What was paid may be told whole, by the piece, or coin by coin.
    const wrong = (kind, moved) => {
      const sums = coinsMoved(kind, line, lang), total = sums.reduce((n, a) => n + a.bits, 0);
      return sums.length > 0 && !(moved && (total === moved || sums.some(a => moved % a.bits === 0 && moved / a.bits <= 12 || (f.sums || []).includes(a.bits))));
    };
    if (wrong('paid', f.spent)) return { code: 'paid' };
    if (wrong('gained', f.gained)) return { code: 'gained' };
  }
  const packed = PACKED[lang].exec(s);
  if (packed && carriable(packed[2], /^(?:tus?|your)$/u.test(packed[1]), lang) && real(packed) && !amountsIn(segment).length && !/\b(?:guardo|meto|echo|pongo|guardar|meter|put|stow|tuck|pack)\b/u.test(fold(f.said))) {
    const have = new Set(f.owned.flatMap(n => fold(n).match(/\p{L}{4,}/gu) || []).map(stemOf));
    const words = (packed[2].match(/\p{L}{4,}/gu) || []).map(stemOf);
    // Coins are the purse's business, not a thing in the pack.
    if (words.length && !words.some(w => have.has(w)) && !/\b(?:monedas?|olas?|mareas?|anclas?|orsal(?:es)?|coins?|bits?|tides?|anchors?|orsals?|change|cambio|dinero|money)\b/u.test(packed[2])) return { code: 'item' };
  }
  if (f.hours && wrongHours(segment.trim(), f, lang)) return { code: 'time' };
  return null;
}

export function withoutFalseClaims(narration, facts) {
  const lang = facts.language === 'es' ? 'es' : 'en', codes = []; let place = null, afterQuote = false, kept = '';
  const text = String(narration || '').replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»|[^.!?…\n"“«]+[.!?…]*|[.!?…]+/gu, part => {
    if (/^["“«]/u.test(part)) { afterQuote = true; kept+=part+'\n'; return part; }
    // ", dice Nell, y te mira": the tail of a line of dialogue belongs to it.
    const tail = afterQuote && /^\s*[,—–-]?\s*\p{Ll}/u.test(part); afterQuote = false;
    const departure=facts.wishCast?.length&&partsInProse(kept+part,facts.wishCast).length;
    const bad = departure?{code:'departure'}:tail ? null : judge(part, facts, lang);
    if (!bad) {kept+=part+'\n';return part;}
    codes.push(bad.code); place ||= bad.place || null;
    return /^\s+/u.exec(part)?.[0] || '';
  }).replace(/ {2,}/gu, ' ').replace(/ +\n/gu, '\n').replace(/\n{3,}/gu, '\n\n').trim();
  return { text: codes.length ? text : String(narration || ''), removed: codes, place };
}

// A claim is never cut in silence when the player had asked for that very thing: being told nothing is what makes
// somebody ask again and again. One plain line, from the save, in the same turn.
const ASKED = {
  place: /\b(?:voy|vamos|vamonos|ir|camino|caminamos|vuelvo|volvemos|regreso|regresamos|llevame|llego|llegamos|salgo|salimos|entro|entramos|go|goes|going|walk|head|return|lead me|take me|enter|leave)\b/u,
  paid: /\b(?:pago|pagar|pagamos|le doy|entrego|compro|pido|pay|give|buy|order|hand)\b/u,
  gained: /\b(?:cobro|cobrar|vendo|recibo|pido|mi paga|mi dinero|sell|collect|receive|my pay|my money)\b/u,
  item: /\b(?:compro|cojo|tomo|agarro|recojo|quiero|dame|pido|buy|take|grab|pick|want|give me)\b/u,
  days: /\b(?:espero|esperamos|dormimos|duermo|descans\w+|dias?|semanas?|wait|sleep|rest|days?|weeks?)\b/u,
};
ASKED.time = ASKED.days;
export function plainTruth(codes, facts, { place, clock, lang, empty }) {
  const said = fold(facts.said), wanted = codes.filter(c => ASKED[c]?.test(said)), c = wanted[0] || (empty ? 'place' : null);
  if (!c) return '';
  const es = lang === 'es';
  return { place: es ? `Sigues en ${place}.` : `You are still in ${place}.`, paid: es ? 'No se ha cobrado nada todavía.' : 'Nothing has been charged yet.', gained: es ? 'No ha entrado dinero en tu bolsa.' : 'No money has come into your purse.',
    item: es ? 'Eso no está entre tus cosas.' : 'That is not among your things.', days: es ? `Son las ${clock} del mismo día.` : `It is ${clock} on the same day.`, time: es ? `Son las ${clock}.` : `It is ${clock}.` }[c];
}

// ---- What the player corrects in an aside. It outlives the last few turns, and the line it corrects does not.
// Coins, things, the hour and who is where are the engine's: those have their own repairs and never become a "fact".
const LEAD = /^(?:(?:oye|hey|flare|dm|gm|por favor|please|pero|but|ya te dije(?: que)?|te dije que|i told you(?: that)?|correccion|correction)[,: ]+)*/iu;
const CORRECTS = /^(?:no[,.: ]|eso no|en realidad|corrijo|te equivoc|esta mal|eso esta mal|nunca|jamas|actually|that['’]?s not|that is not|that did not|that didn['’]t|wrong|you are wrong|you['’]re wrong|i never|we never|it was not|it wasn['’]t)|^(?:correccion|correction|ya te dije|te dije|i told you)/u;
const ENGINE_OWNS = /\b(?:olas?|mareas?|anclas?|orsal(?:es)?|bits?|tides?|anchors?|orsals?|dinero|monedas?|money|coins?|inventario|inventory|mochila|son las|la hora|o['’]?clock|el reloj|clock|vida|health|nivel|level|pagu?e|cobr\w+|paid|charged|cuesta|precio|price)\b/u;
export function readCorrection(asides) {
  const raw = [asides].flat().filter(Boolean).join('. ').replace(/\s+/gu, ' ').trim(), t = fold(raw);
  if (raw.length < 4 || raw.length > 400 || /[?¿]/u.test(raw) || !CORRECTS.test(t.replace(/^(?:(?:oye|hey|flare|dm|gm|pero|but)[,: ]+)*/u, ''))) return null;
  // "Don't do X" is a direction for the scene, not something that did or did not happen.
  if (/^(?:no (?:hagas|digas|dejes|quiero|me|lo|la|te|cambies|muevas|puedo|se|sé)\b|no,? (?:gracias|importa))/u.test(t)) return null;
  const line = raw.replace(LEAD, '').replace(/^(?:no[,.:]\s*|en realidad,?\s*|actually,?\s*|corrijo:?\s*)+/iu, '').trim();
  const empty = !line || /^(?:eso no (?:fue|paso|es|ocurrio)[^,;:]*|that['’]?s not (?:what happened|right|true|it)|that is not (?:what happened|right|true)|that (?:did not|didn['’]t) happen|esta mal|eso esta mal|te equivocas?|te equivocaste|wrong|you['’]re wrong|you are wrong)\.?$/u.test(fold(line));
  return { text: empty || line.length < 8 ? null : line, stands: !empty && !ENGINE_OWNS.test(fold(line)) };
}
