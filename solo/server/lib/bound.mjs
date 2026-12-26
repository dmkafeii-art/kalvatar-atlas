// Where the player is trying to get to, however it is put: "(quiero llegar a la zapatería YA)", "le sonrío a Nell y
// vamos a la tienda", or a plain "sí, vamos" to the person who just proposed the place. This only reads words. The
// engine decides whether the place exists, who comes and what it costs, and nobody is named here.
import { fold } from './continuity.mjs';

const L = '(?![\\p{L}])', B = '(?<![\\p{L}])';
const SOON = "(?:ya|ahora(?: mismo)?|de una(?: (?:vez|buena vez))?|por fin|al fin|directo|directamente|derecho|juntos|juntas|todos|todas|rapido|solo|now|right now|already|finally|straight|directly|right|just|together|quickly|back)";
const GAP = `(?: ${SOON})*`;
const ES = "(?:ir(?:nos|me)?|vamos|vamonos|vayamos|voy|nos vamos|me voy|lleg(?:ar|amos|uemos|ue|o)|entr(?:ar|amos|emos|o)|llev(?:a|e|es|as|en|ar)(?:nos|me)|(?:nos|me) llev(?:a|e|es|as|en)|gui(?:a|ar)(?:nos|me)|(?:nos|me) gui(?:a|e|es|as)|camin(?:amos|emos|o)|sig(?:amos|o)|seguimos|corr(?:emos|amos|o)|salt(?:ar|a|emos|amos)|pas(?:ar|emos|amos)|est(?:ar|emos)|aparec(?:er|emos)|pon(?:nos|me|er(?:nos|me)))";
const EN = "(?:go|get(?: us| me)?|head|walk|be|arrive|skip|jump|move|continue|run|(?:take|bring|lead|guide|put) (?:us|me))";
const TARGET = "([\\p{L}'’]+(?: [\\p{L}'’]+){0,6})";
const MOVE = [
  new RegExp(`${B}${ES}${GAP}(?: con [\\p{L}]+)?${GAP} (?:a|en|hasta|hacia|para)(?=l |l? )(?:l)? ?${TARGET}`, 'u'),
  new RegExp(`${B}${EN}${GAP}(?: with [\\p{L}]+)?${GAP} (?:to|at|into|in|inside) ${TARGET}`, 'u'),
];
// A complaint in a note: "todavía no hemos llegado a la zapatería", "we still haven't reached the shoe shop".
const STUCK = [
  new RegExp(`${B}(?:no hemos llegado|no llegamos|seguimos sin (?:llegar|ir)|sin haber llegado|no estamos)${GAP}(?: todavia| aun)? (?:a|en)l? ?${TARGET}`, 'u'),
  new RegExp(`${B}(?:haven'?t (?:arrived|gotten|got|made it)|not (?:arrived|there)|aren'?t)${GAP} (?:to|at|in) ${TARGET}`, 'u'),
  new RegExp(`${B}(?:haven'?t reached)${GAP} ${TARGET}`, 'u'),
];
// The place ends where the next thought begins.
const TAIL = new RegExp(`\\s+(?:${SOON}|y|e|o|pero|sin|con|para|por|porque|que|donde|cuando|antes|en este momento|and|or|but|without|with|for|please|where|because|before|so)${L}.*$`, 'u');
const DENIED = new RegExp(`${B}(?:no|nunca|tampoco|todavia|aun|ni|not|never|don'?t|won'?t|yet)${L}`, 'u');
const PLANNED = new RegExp(`${B}(?:si|cuando|manana|mas tarde|luego|despues|algun dia|tal vez|quizas?|a lo mejor|esta noche|podriamos|podria|recuerdo|if|when|tomorrow|later|after|maybe|perhaps|someday|could|might|tonight|remember)${L}`, 'u');
// Said together with a purchase, a payment or a blow, the whole line belongs to its own parser or to the narrator.
const BUSINESS = new RegExp(`${B}(?:compr\\p{L}*|pag(?:o|amos|ar|ue)|vend\\p{L}+|atac\\p{L}*|golpe\\p{L}*|rob(?:o|ar|amos)|buy|pay|sell|attack|hit|steal)${L}`, 'u');
export const PLACE_WORD = new RegExp(`${B}(?:tiendas?|puestos?|mercados?|bazar|puertos?|muelles?|talleres?|taller|casas?|templos?|santuario|plazas?|barrios?|distritos?|playas?|faro|calle|banco|logia|gremio|teatro|biblioteca|astillero|barco|botica|sastre|zapatero|herrero|joyero|\\p{L}{3,}er[ií]a|shops?|stores?|stalls?|markets?|bazaar|harbou?r|docks?|workshop|house|temple|shrine|square|quarter|district|beach|lighthouse|bank|lodge|guild|theat(?:er|re)|library|shipyard|ship|smithy|bakery|apothecary|cobbler|tailor|jeweler|blacksmith)${L}`, 'u');

// Somebody's own place, or somebody else's going ("debía ir a su casa"), is not where the player is heading.
const THEIRS = new RegExp(`^(?:su|sus|his|her|their)${L}`, 'u'), OTHERS = new RegExp(`${B}(?:debia|deberia|debio|tenia que|tuvo que|tiene que|suele|solia|puede|debe|should have|had to|has to|supposed to)(?: haber(?:se)?)? *$`, 'u');
const trim = s => { const t = String(s || '').replace(TAIL, '').trim(); return !t || THEIRS.test(t) || t.split(' ').length > 6 ? null : t; };
function clauses(text, { aloud = false } = {}) {
  return fold(aloud ? text : String(text).replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' . ')).replace(/[“”«»"¡*_·]/gu, ' ').split(/(?<=[?])|[.!;,:\n()]+/u).map(c => c.replace(/\s+/gu, ' ').trim()).filter(Boolean);
}
export function headedTo(text, { note = false } = {}) {
  const src = String(text || '');
  if (!src.trim() || src.length > 500 || !note && BUSINESS.test(fold(src))) return null;
  let out = null;
  for (const c of clauses(src, { aloud: true })) {
    if (note) { const m = STUCK.map(r => c.match(r)).find(Boolean); if (m) { out = trim(m[1]) || out; continue; } }
    if (!note && /[?¿]/u.test(c) || PLANNED.test(c) || DENIED.test(c)) continue;
    const m = MOVE.map(r => c.match(r)).find(Boolean); if (m && !OTHERS.test(c.slice(0, m.index))) out = trim(m[1]) || out;
  }
  return out;
}

// "Sí, vamos", "adelante, Didi", "la seguimos": agreement and nothing else.
const YES = "(?:si|claro|dale|vale|ok|okay|bueno|perfecto|de acuerdo|esta bien|me parece(?: bien)?|por supuesto|listo|yes|sure|of course|alright|all right|sounds good|fine)";
const GO = "(?:vamos|vamonos|vayamos|adelante|en marcha|andando|(?:te|la|lo|los|las) (?:sigo|seguimos)|(?:sigo|seguimos) a [\\p{L}]+|(?:llevanos|llevame|guianos|guiame)|let'?s go|lead the way|go on|(?:i|we) (?:follow|go)(?: (?:her|him|them|you|[\\p{L}]+))?|after you)";
const AGREE = new RegExp(`^(?:${YES}[ ,.!]*)*(?:(?:pues|entonces|ya|then)[ ,]*)?(${GO})?(?:[ ,.!]+(?:pues|entonces|ya|then|all[ai]|${SOON}|con [\\p{L}]+|with [\\p{L}]+|[\\p{L}]{2,14}))?[ .!]*$`, 'u');
export function agreesToGo(text) {
  const t = fold(text).replace(/["“”«»*¡]/gu, ' ').replace(/\s+/gu, ' ').trim();
  if (!t || t.length > 60 || /[?¿]/u.test(text) || DENIED.test(t) || PLANNED.test(t.replace(/^(?:claro que )?si(?![\p{L}])/u, ''))) return null;
  const m = t.match(AGREE); if (!m) return null;
  return m[1] ? 'go' : new RegExp(`^${YES}(?:[ ,.!]+${YES}|[ ,.!]+(?:gracias|thanks|por favor|please))*[ .!]*$`, 'u').test(t) ? 'yes' : null;
}

// The place somebody has just proposed. `asked` when it was the question the reply ends on.
const CUE = new RegExp(`${B}(?:vamos|vayamos|vamonos|ir|vengan|ven|sigan(?:me)?|sigue(?:me)?|llev\\p{L}+|gui\\p{L}+|camino|rumbo|parada|destino|acompan\\p{L}+|conozco|tengo en mente|pas(?:ar|emos|amos)|desplazamiento|let'?s|go|head|come|follow|take you|lead|way|next stop|i know|have in mind|stop by)${L}`, 'u');
const NOUN = new RegExp(`${B}((?:tienda de (?:ropa|vestidos|trajes|abrigos|botas|zapatos|calzado|moda)|(?:clothes|clothing|dress|boot|shoe|coat) (?:shop|store)|zapater[ií]a|zapatero|sastrer[ií]a|sastre|modista|costurera|tailor(?:'s)?|dressmaker|bootmaker|shoemaker|cobbler|boutique|armer[ií]a|armero|tienda de armas|armou?ry|armou?rer|weapon ?smith|weapons? shop|posada|taberna|inn|tavern))${L}`, 'gu');
export function proposedPlace(text, sites = []) {
  const parts = clauses(String(text || '').replace(/,/gu, ' '), { aloud: true }), last = [...parts].reverse().find(c => /[?¿]/u.test(c));
  let hit = null;
  for (const c of parts) {
    if (DENIED.test(c.replace(/^no (?=.*\?)/u, '')) && !/pendiente|pending/u.test(c) || !CUE.test(c)) continue;
    const found = [...c.matchAll(NOUN)].map(m => ({ at: m.index, name: m[1] }));
    for (const s of sites) { const n = fold(s).replace(/^(?:the|el|la|los|las) /u, ''), at = n.length > 4 ? c.indexOf(n) : -1; if (at >= 0) found.push({ at, name: s }); }
    if (found.length) { const name = found.sort((a, b) => b.at - a.at)[0].name; hit = { name, asked: c === last || Boolean(hit?.asked && hit.name === name) }; }
  }
  return hit;
}

// A quote that only inherited the voice of the one before it: the prose between them turns to somebody else.
// "«…para los dos.» Nell mira sus zapatos. «¿Para los dos?»" is Nell's line.
export function turnedVoice(before, quote, people) {
  const sentences = String(before || '').trim().split(/(?<=[.!?…])\s+|\n+/u).filter(Boolean), beat = sentences.at(-1) || '';
  const named = people.filter(p => new RegExp(`${B}${fold(p.name).split(' ')[0]}${L}`, 'u').test(fold(beat)));
  if (named.length !== 1) return null;
  const who = fold(named[0].name).split(' ')[0];
  return new RegExp(`^[—–-]?\\s*${who}(?: [\\p{L}'’-]+)? \\p{L}`, 'u').test(fold(beat)) && !new RegExp(`${B}${who}${L}`, 'u').test(fold(quote)) ? named[0].id : null;
}
// A quote given to the wrong one of two: "Didi se aparta y mira a Nell antes de dirigirse a ti. «…» Nell asiente. «…»".
// The first line is Didi's. It takes the beat opening on one person and turning to speak, or the next beat opening on
// the one the line was given to, as somebody who only then answers.
const SPEAKS = new RegExp(`${B}(?:(?:antes de |para )?dirigir(?:se|te)|se dirige|toma la palabra|(?:te|les|nos) (?:habla|dice|pregunta|explica)|rompe el silencio|before (?:speaking|addressing|turning)|turns to you|speaks|addresses you|clears (?:her|his|their) throat)${L}`, 'u');
// "«…» Se vuelve hacia ti con una sonrisa. «…» Nell sonríe": a beat with no name goes on with whoever spoke before it.
const GOES_ON = new RegExp(`^[—–-]?\\s*(?:(?:luego|entonces|despues|y|then|and) )?(?:se|te|le|les|la|lo|baja|alza|levanta|sonrie|rie|suspira|asiente|niega|respira|traga|duda|mira|toma|aprieta|senala|hace|guarda|she|he|her|his)${L}`, 'u');
// The one person the last sentence before a line is about: "A tu lado, Nell levanta la mano." Not the one looked at.
export function openedBy(before, quote, people) {
  const beat = fold(String(before || '').trim().split(/(?<=[.!?…])\s+|\n+/u).filter(Boolean).at(-1) || ''), first = p => fold(p.name).split(' ')[0];
  const named = people.filter(p => new RegExp(`${B}${first(p)}${L}`, 'u').test(beat));
  if (named.length !== 1 || new RegExp(`${B}${first(named[0])}${L}`, 'u').test(fold(quote))) return null;
  return new RegExp(`(?:^|[,;:] |${B}(?:y|e|and|then|luego|entonces) )[—–-]?\\s*${first(named[0])}(?: (?!(?:a|de|con|y|and|to|of)${L})[\\p{L}'’-]+){1,2}`, 'u').test(beat) ? named[0] : null;
}
export function openingVoice(before, quote, after, label, people, prev = null) {
  const sentences = String(before || '').trim().split(/(?<=[.!?…])\s+|\n+/u).filter(Boolean), beat = fold(sentences.at(-1) || '');
  const opens = (s, p) => new RegExp(`^[—–-]?\\s*${fold(p.name).split(' ')[0]}(?: [\\p{L}'’-]+)? \\p{L}`, 'u').test(s);
  const who = people.find(p => opens(beat, p)) || openedBy(before, quote, people), mine = people.find(p => p.id === label);
  const last = prev && prev !== label && people.find(p => p.id === prev), calls = p => new RegExp(`${B}${fold(p.name).split(' ')[0]}${L}`, 'u').test(fold(quote));
  if (mine && last && GOES_ON.test(beat) && !people.some(p => new RegExp(`${B}${fold(p.name).split(' ')[0]}${L}`, 'u').test(fold(before))) && !calls(last) && opens(fold(String(after || '').trim()), mine)) return last.id;
  if (!who || !mine || who.id === label || new RegExp(`${B}${fold(who.name).split(' ')[0]}${L}`, 'u').test(fold(quote))) return null;
  return SPEAKS.test(beat) || opens(fold(String(after || '').trim()), mine) ? who.id : null;
}
// Between two quotes nobody new is named and the gesture has no owner: the voice is still the same.
export function sameVoice(gap, quote, id, people) {
  const beat = fold(String(gap || '').trim()), me = people.find(p => p.id === id), has = (p, s) => new RegExp(`${B}${fold(p.name).split(' ')[0]}${L}`, 'u').test(s);
  return Boolean(me) && !people.some(p => has(p, beat)) && GOES_ON.test(beat) && !has(me, fold(quote));
}
// The prose names the speaker after the quote with a verb of saying. "Didi sonríe" opens a new beat and names nobody.
const SAY = "(?:dice|dijo|pregunta|pregunto|responde|respondio|contesta|contesto|anade|anadio|murmura|murmuro|susurra|susurro|exclama|exclamo|comenta|comento|replica|replico|explica|explico|bromea|insiste|admite|continua|says|said|asks|asked|replies|replied|answers|answered|adds|added|murmurs|murmured|whispers|whispered|calls|continues|admits|jokes)";
export const saidBy = tail => new RegExp(`^[\\s,—–-]*(?:(?:te|le|les|me|nos|se) )?(?:${SAY}${L}|[\\p{L}'’-]+(?: [\\p{L}'’-]+)? (?:(?:te|le|les|me|nos|se) )?${SAY}${L})`, 'u').test(fold(String(tail || '').slice(0, 90)));

// What the player writes to the GM can be a wish for the story ("que llueva", "introduce una pista") or simply what
// they do: "Compramos unas botas", "le pago a Didi", "quiero dormir". The second is done, not considered.
const ONE = "(?:voy|compro|pago|doy|entrego|tomo|llevo|abrazo|beso|entro|salgo|subo|bajo|pregunto|pido|ordeno|hablo|saludo|duermo|descanso|espero|alquilo|reservo|vendo|uso|busco|miro|reviso|ataco|abro|cierro|agarro|recojo|invito|trabajo|juego|apuesto|bebo|visito|regreso|vuelvo|sigo|camino|corro|contrato|cambio|visto|pongo|quito|guardo|regalo|ofrezco|digo|acepto|rechazo|bailo|ceno|desayuno|almuerzo|exploro|investigo|leo|canto|sirvo|ayudo|enciendo|despierto|levanto|siento)";
const MANY = "(?:vamos|vamonos|vayamos|(?!(?:quer|pod|deb|ten|est|sab|cre|somos|ser|nec|segu(?:imos)? sin))[\\p{L}]{2,}(?:amos|emos|imos))";
const DO = "(?:comprar|ir|irnos|irme|llegar|entrar|salir|pagar|dormir|descansar|hablar|comer|cenar|desayunar|beber|subir|bajar|volver|regresar|visitar|buscar|alquilar|reservar|vender|trabajar|esperar|bailar|jugar|contratar|caminar|cambiarme|vestirme|abrazar|besar|preguntar|pedir)[\\p{L}]{0,4}";
const ACTS = [
  new RegExp(`^(?:(?:ya|ahora|entonces|bueno|ok|yo|nosotros|(?:[\\p{L}]+ y yo)|(?:los|las) (?:dos|tres)) )*(?:no )?(?:(?:me|nos|le|les|lo|la|los|las|te|se) ){0,2}(?:${ONE}|${MANY})${L}`, 'u'),
  new RegExp(`^(?:(?:ya|ahora) )?(?:quiero|queremos|quisiera|necesito|necesitamos|prefiero|toca|hora de|voy a|vamos a|mejor) (?:ya )?${DO}${L}`, 'u'),
  /^(?:let'?s|we(?:'ll| will)?|i(?:'ll| will)?|[\p{L}]+ and i) (?!(?:want|would|need|like|wish|feel|think|hope|prefer|could|should|might|can|don|do not|am|are|was|were|have|had)(?![\p{L}]))[\p{L}]+/u,
  /^(?:i|we) (?:want|need|would like) to (?:buy|go|get|enter|leave|pay|sleep|rest|talk|eat|dine|drink|return|visit|rent|sell|work|wait|dance|play|hire|walk|kiss|hug|ask|order)(?![\p{L}])/u,
];
const WISH = new RegExp(`${B}(?:introduc\\p{L}*|haz(?:me)? que|que (?:pase|ocurra|suceda|aparezca|llegue|llueva)|escena|narra\\p{L}*|describ\\p{L}*|ritmo|tono|historia|dm|gm|introduce|make it|narrat\\p{L}*|scene|pace|tone|story|describe)${L}`, 'u');
export function statesAct(note) {
  const t = fold(note).replace(/[*_"“”«»¡]/gu, ' ').replace(/\s+/gu, ' ').trim();
  if (!t || t.length > 400 || /[?¿]/u.test(note) || WISH.test(t) || PLANNED.test(t.split(/[.;]/u)[0]) || /^(?:no|don'?t)(?![\p{L}])/u.test(t)) return false;
  return ACTS.some(r => r.test(t));
}
