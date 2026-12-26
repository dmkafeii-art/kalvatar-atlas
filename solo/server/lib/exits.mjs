// Leaving a building inside a roleplay line: "*I take her hand and we leave the inn* lead the way". Only what is
// done counts, never what is said aloud, asked, refused or planned for later. Returns 'street', 'room' or null.
import { fold } from './continuity.mjs';

const HOUSE = '(?:posada|taberna|tienda(?: de ropa)?|sastreria|local|lugar|edificio|establecimiento)';
const ROOM = '(?:cuarto|habitacion|recamara)';
const WITH = "(?: (?:junt[oa]s|de la mano|tomados de la mano|del brazo|together|hand in hand|arm in arm|(?:con|with) [\\p{L}' ]{1,40}?))?";
const LEAD = "^(?:(?:entonces|luego|despues|ya|por fin|al fin|juntos|juntas|mientras|en lo que|then|finally|together|as|while|so) )*(?:(?:yo|nosotros|ambos|los dos|i|we|both of us|we both) )?(?:(?:finally|then|both) )?";
const WISH = "(?:(?:quiero|queremos|quisiera|vamos a|voy a|want to|would like to|let's|i'd like to|going to) (?:que )?)?";
const OUT = '(?:salgo|salimos|sal|salir|salgamos|salgan)';
const AIR = '(?:(?:a|hacia) (?:la calle|el exterior|la noche)|al (?:exterior|aire libre|paseo|fresco)|afuera|fuera|a (?:pasear|caminar|dar (?:un paseo|una vuelta|la vuelta)|tomar aire|andar)|de paseo)';
const STREET = [
  new RegExp(LEAD + WISH + OUT + WITH + ' (?:de (?:la |el |esta |este |nuestra )?|del )' + HOUSE + '(?![\\p{L}])', 'u'),
  new RegExp(LEAD + WISH + OUT + WITH + ' (?:de aqui|' + AIR + ')(?![\\p{L}])', 'u'),
  new RegExp(LEAD + '(?:me voy|nos vamos|irnos|nos fuimos|vamonos)' + WITH + ' (?:(?:de (?:la |esta )?|del )' + HOUSE + '|a la calle|afuera)(?![\\p{L}])', 'u'),
  new RegExp(LEAD + '(?:la|lo|las|los|te) (?:llevo|llevamos|saco|guio|conduzco) (?:afuera|a la calle|fuera de (?:la |esta )?' + HOUSE + ')(?![\\p{L}])', 'u'),
  new RegExp(LEAD + WISH + "(?:leave|exit|leaving|step out of|walk out of|head out of|go out of|get out of) (?:the|this|our) (?:inn|tavern|shop|store|premises|building|clothing shop)(?![\\p{L}])", 'u'),
  new RegExp(LEAD + WISH + '(?:(?:step|walk|head|go)' + WITH + ' (?:outside|out(?: (?:into|to|onto) the (?:street|night|open)|side| for a (?:walk|stroll)| together)?$|out (?:into|to|onto) the (?:street|night)|out for a (?:walk|stroll))|go for a (?:walk|stroll))(?![\\p{L}])', 'u'),
  new RegExp(LEAD + '(?:lead|take) (?:her|him|them|you) (?:outside|out of (?:the|this) (?:inn|tavern|shop|building)|out (?:in)?to the street)(?![\\p{L}])', 'u'),
];
const HALL = [
  new RegExp(LEAD + WISH + '(?:vuelvo|volvemos|volver|regreso|regresamos|regresar|voy|vamos|ir)' + WITH + ' al (?:salon|comedor)(?: comun)?(?![\\p{L}])', 'u'),
  new RegExp(LEAD + WISH + OUT + WITH + ' (?:de (?:la |mi |nuestra |esta )?|del (?:mi )?|de (?:el|nuestro|este) )' + ROOM + '(?![\\p{L}])', 'u'),
  new RegExp(LEAD + WISH + '(?:bajo|bajamos|bajemos|bajar)' + WITH + ' (?:a (?:comer|cenar|desayunar|la posada|la taberna|la sala)|al (?:salon|comedor|comun)|(?:las )?escaleras abajo|las escaleras|por las escaleras|juntos|juntas)(?![\\p{L}])', 'u'),
  new RegExp(LEAD + WISH + "(?:leave|exit|step out of|walk out of) (?:the|my|our|this) room(?![\\p{L}])", 'u'),
  new RegExp(LEAD + WISH + '(?:go|walk|head|come)(?: back)? (?:downstairs|down the stairs)(?![\\p{L}])', 'u'),
];
const LATER = /\b(?:luego vamos|mas tarde|manana|algun dia|despues de|cuando|si|tal vez|quizas?|antes de|casi|a punto de|later|tomorrow|when|if|maybe|perhaps|someday|before|almost|about to|after)\b/u;
const NOT = /\b(?:no|nunca|sin|todavia|aun|not|never|don't|without|yet)\b/u;

// Thumbs slip: "salimos del cuanto", "la pozada", "la teinda". Only a word standing right where a place goes is mended,
// and only when it is one slip away, so the rest of the engine never reads a room as "how much".
const PLACES_M = ['cuarto'], PLACES_F = ['habitacion', 'posada', 'taberna', 'tienda'], REAL = new Set(['cuarzo', 'cuadro', 'cuatro', 'cuartos', 'cuento', 'canto', 'pasada', 'posados', 'tienta', 'tiende', 'tiendas', 'posadas', 'tabernas', 'parada', 'pesada', 'posado', 'tienen']);
function slip(a, b) { // one letter wrong, missing, extra or swapped
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2);
}
export function mendPlaces(text) {
  return String(text || '').replace(/(?<!\p{L})(del|al|el|mi|nuestro|la|nuestra)(\s+)(\p{L}{5,11})(?!\p{L})/giu, (all, art, gap, word) => {
    const w = fold(word), list = /^(?:la|nuestra)$/iu.test(art) ? PLACES_F : /^mi$/iu.test(art) ? [...PLACES_M, ...PLACES_F] : PLACES_M;
    if (REAL.has(w) || list.includes(w)) return all;
    const hit = list.find(p => slip(w, p));
    return hit ? art + gap + hit.replace('habitacion', 'habitación') : all;
  });
}

// Indoors, going down or going out needs no destination: "*bajamos*", "salgamos", "la llevo abajo". A thing after the
// verb is something else ("bajo la voz", "le bajo la cremallera", "salgo de la cama").
const AFTER = "(?= *$| (?:juntos|juntas|ya|rapido|corriendo|desayunar|cenar|de la mano|del brazo|con|a|al|por|hacia|y|sin|para|abajo|together|with|now|and|to|hand)(?![\\p{L}]))";
const DOWN = new RegExp("(?:^|[^\\p{L}])(?<!(?:le|la|lo|se|te|les|los|las|que) )(?:(?:bajo|bajamos|bajemos|salgo|salimos|salgamos)(?! (?:a|al) (?:su|sus) )" + AFTER + "|(?:voy|vamos|vayamos|vamonos|corremos|corro|(?:la|lo|las|los|te|me|nos) llev(?:o|amos)|guio|guiamos)(?: [\\p{L}']+){0,5}? (?:para |hacia )?abajo(?![\\p{L}])|(?:i|we|let'?s)(?:'ll| will|'re| are)? (?:\\p{L}+ )?(?:go(?:ing)?|head(?:ing)?|walk|run)(?: back)? (?:down|downstairs|out)" + AFTER + "|(?:take|lead) (?:her|him|them|you) downstairs|(?:leave|exit)(?: together)?$)", 'u');
const AWAY = /(?<!\p{L})(?:voy|vamos|vayamos|vamonos|nos vamos|me voy|(?:la|lo|las|los|te|me|nos) llev(?:o|amos)|let'?s go|we go|we leave|i go)(?: (?!no )[\p{L}']+){0,3}? (?:afuera|a la calle|de aqui|de este lugar|outside|out of here|out to the street)(?!\p{L})|(?<!\p{L})(?:camin(?:o|amos)|voy|vamos|nos vamos|partimos|parto|(?:i|we) (?:walk|head|go))(?: (?:juntos|juntas|together))? (?:hacia (?:el|la|los|las)|al|a la|a los|to the|toward the|towards the) (?:puerto|muelles?|mercado|plaza|playa|faro|barco|harbor|harbour|docks?|market|square|beach|lighthouse|ship)(?!\p{L})/u;
const SAID = /(?<!\p{L})(?:vamos|vayamos|vamonos|nos vamos|bajemos|bajamos|salgamos|salimos|let'?s|we)(?!\p{L})/u;
export function headsOut(text, { inRoom = false } = {}) {
  const src = String(text || ''), aloud = [...src.matchAll(/"[^"]*"|“[^”]*”|«[^»]*»/gu)].map(m => m[0]);
  const read = (raw, spoken) => fold(raw).replace(/[^.!?;:\n*]*\?/gu, ' ').replace(/[¿¡"“”«»]/gu, ' ').split(/[.!;,:*()\n]+|\s(?:pero|but)\s/u).map(c => c.replace(/\s+/gu, ' ').trim()).flatMap(c => {
    if (!c || PLANNED.test(c) || DENIED.test(c) || LATER.test(c)) return [];
    return c.split(/\s(?:y|e|and|then)\s/u).map((p, i) => i && /^(?:go|head|walk|run|leave|exit)\b/u.test(p) ? 'i ' + p : p).map(p => spoken && !SAID.test(p) ? null : AWAY.test(p) ? 'street' : inRoom && DOWN.test(p) ? 'room' : null).filter(Boolean);
  });
  const hits = [...read(src.replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' . '), false), ...aloud.flatMap(q => read(q, true))];
  return hits.includes('street') ? 'street' : hits[0] || null;
}

export function spokenExit(text) {
  const f = fold(String(text || '').replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' . ')).replace(/[^.!?;\n*]*\?/gu, ' ').replace(/[¿¡]/gu, ' ');
  let where = null;
  for (const raw of f.split(/[.!;,:*\n]+|\s(?:y|e|and)\s/u)) {
    const c = raw.replace(/\s+/gu, ' ').trim();
    if (!c || NOT.test(c) || LATER.test(c)) continue;
    if (STREET.some(r => r.test(c))) return 'street';
    if (HALL.some(r => r.test(c))) where = 'room';
  }
  return where;
}

// Going up to one's own room, however it is told: "*tomo su mano y subimos juntos a la habitación*", "*entro al
// cuarto con ella*", "*I lead her up to our room*". The caller decides who comes along.
const UP = "(?:subo|subimos|subamos|voy|vamos|entro|entramos|entremos|regreso|regresamos|vuelvo|volvemos|nos vamos|me voy|nos retiramos|me retiro|(?:me )?(?:la|lo|los|las|te|nos) (?:llevo|subo|guio|conduzco|cargo)|(?:i|we|and|then) (?:\\p{L}+ )?(?:go|head|walk|climb|return|retire|step|slip|run|enter)|(?:i )?(?:lead|take|carry|bring) (?:her|him|them|you))";
const ROOM_UP = [
  new RegExp(LEAD + WISH + UP + WITH + " (?:de vuelta |las escaleras |en brazos )?(?:a|al|en|hacia|hasta) ?(?:(?:la|el|mi|nuestr[oa]) )?" + ROOM + '(?![\\p{L}])', 'u'),
  new RegExp(LEAD + WISH + UP + " (?:\\p{L}+ )?(?:back )?(?:up )?(?:together )?(?:(?:in)?to |upstairs to )?(?:my|our|the) (?:rented )?room(?![\\p{L}])", 'u'),
];
// Not a list of sentences: the player's own movement (I, we, or taking somebody along) and, a few words later in the
// same breath, a room or the way up. Said aloud it counts when it includes the other: "vamos al cuarto, Nell".
const ME = "(?:sub(?:o|imos|amos)|voy|vamos|vayamos|vamonos|(?:me|nos) (?:voy|vamos|retiro|retiramos|escapo|escapamos|meto|metemos|encierro|encerramos)|regres(?:o|amos|emos)|vuelvo|volvemos|volvamos|entr(?:o|amos|emos)|corr(?:o|emos|amos)|camin(?:o|amos|emos)|llev(?:o|amos|emos)|jal(?:o|amos)|arrastr(?:o|amos)|tir(?:o|amos) de|gui(?:o|amos)|conduzco|carg(?:o|amos)|empuj(?:o|amos)|acompan(?:o|amos)|(?:quiero|queremos|quisiera|voy a|vamos a|nos vamos a|me voy a|prefiero|necesito|toca|mejor) (?:subir|ir|irnos|irme|volver|regresar|entrar|llevar(?:la|lo|las|los|te|me)?|retirarnos|retirarme|escaparnos)|(?:i|we)(?:'ll| will|'re| are|'m| am)? (?:\\p{L}+ )?(?:go(?:ing)?|head(?:ing)?|walk|climb|run|slip|step|return|retire|enter|take|taking|lead|carry|pull|bring|drag|follow)|(?:want|going|need|like) to (?:go|head|return|take|bring|be)|let'?s (?:go|head|return|slip|get))";
const TO_ROOM = "(?:(?:a|al|en|hacia|hasta|para|to|into|in|up to|back to|toward|towards)(?: (?:la|el|mi|tu|nuestr[oa]|the|my|our))? (?:cuarto|habitacion|recamara|alcoba|bedroom|room)|(?:hacia |para )?arriba(?! de)|(?:las )?escaleras(?! abajo)(?= (?:con|juntos|juntas|arriba|de la mano|hacia)|$)|upstairs|up the stairs)(?![\\p{L}])";
const BOUND = new RegExp("(?<![\\p{L}'])" + ME + "(?![\\p{L}])(?: [\\p{L}']+){0,7}? " + TO_ROOM, 'u');
const ALOUD = /(?<!\p{L})(?:vamos|vayamos|vamonos|subamos|subimos|volvamos|volvemos|regresemos|regresamos|nos vamos|nos retiramos|let'?s|we)(?!\p{L})/u;
const PLANNED = /(?<!\p{L})(?:manana|mas tarde|algun dia|cuando|si|tal vez|quizas?|casi|a punto de|esta noche|tomorrow|when|if|maybe|perhaps|someday|almost|about to|tonight|later|antes de|before|luego vamos|despues de|after|otro cuarto|otra habitacion|(?:su|sus|his|her|their) (?:cuarto|habitacion|room)|recuerdo|remember|hablo|hablamos|talk)(?!\p{L})/u;
const DENIED = /(?<!\p{L})(?:no|nunca|sin (?:subir|entrar|volver|ir)|todavia|aun|not|never|don'?t|without going)(?!\p{L})/u;
export function goesUp(text) {
  const src = String(text || ''), aloud = [...src.matchAll(/"[^"]*"|“[^”]*”|«[^»]*»/gu)].map(m => m[0]);
  const read = (raw, spoken) => fold(raw).replace(/[^.!?;:\n*]*\?/gu, ' ').replace(/[¿¡"“”«»]/gu, ' ').split(/[.!;,:*()\n]+|\s(?:pero|but)\s/u).map(c => c.replace(/\s+/gu, ' ').trim()).some(c => {
    if (!c || PLANNED.test(c)) return false;
    // "I take her hand and we go up": the refusal and the movement have to share the same half of the line.
    return c.split(/\s(?:y|e|and|then)\s/u).concat(c).some(p => !DENIED.test(p) && !DENIED.test(c) && (!spoken || ALOUD.test(p)) && (BOUND.test(p) || !spoken && ROOM_UP.some(r => r.test(p))));
  });
  return read(src.replace(/"[^"]*"|“[^”]*”|«[^»]*»/gu, ' . '), false) || aloud.some(q => read(q, true));
}
// Somebody proposed going up, and the other says yes on the next line.
export const speaksOfLeaving = text => /(?<!\p{L})(?:bajar|bajamos|bajemos|salir|salimos|salgamos|abajo|go down|downstairs|leave the room|head out)(?!\p{L})/u.test(fold(text));
export const speaksOfRoom = text => new RegExp(TO_ROOM, 'u').test(fold(text));
export const byMyself = text => /(?<!\p{L})(?:sol[oa]|a solas conmigo|por mi cuenta|sin (?:ella|el|ellos|nadie)|alone|by myself|without (?:her|him|them|anyone))(?!\p{L})/u.test(fold(text));
