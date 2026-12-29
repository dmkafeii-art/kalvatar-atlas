// Who is in the scene, who is not, and how whoever is here feels about being kept waiting. Hidden from the player.
// The engine owns it: the player's own words send somebody away or bring them back, a goodbye told by the DM counts,
// and nobody who is away can be quoted, heard or seen. No model call, no fixed names.
import { fold, quoteNames } from './continuity.mjs';
import { returnAt, eveningMeeting } from './off-duty.mjs';
import { absentActs } from './narrator/review.mjs';

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
const WORD = '(?![\\p{L}\\p{N}])', START = '(?<![\\p{L}\\p{N}])';
const called = n => [...new Set(Object.values(n.name || {}).flatMap(v => [fold(v), fold(v).split(/\s+/u)[0]]))].filter(x => x.length > 2);
const nameRe = n => START + '(?:' + called(n).map(esc).join('|') + ')' + WORD;
// Clauses the player states: no questions, no conditions, no wishes, no memories.
const UNSURE = /(?<!\p{L})(?:si|if|ojala|quizas?|tal vez|maybe|perhaps|cuando|when|recuerdo|remember|imagin\p{L}*|sone|dreamed|nunca|never|no (?:quiero|voy a|pienso|puedo) (?:dejar|irme|salir)|don'?t want to|won'?t)(?!\p{L})/u;
const QUOTES = /"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu;
const clauses = text => fold(text).replace(/[^.!?¿\n"“”«»*;()]*\?/gu, ' ').split(/[.!;\n"“”«»*()]+/u).map(s => s.trim()).filter(Boolean);

const STILL_HERE = '(?! ?(?:conmigo|con nosotros|a mi lado|junto a mi|cerca|aqui conmigo|callad|quiet|mirand|en silencio|dormid|sin palabras|pensativ|with me|with us|beside me|by my side|close|silent|still|quiet|asleep|looking|staring))';
// Several at once, or off on an errand of their own: "se quedaron", "no están", "se fueron de compras".
const NOT_WITH_ME = '(?!.{0,40}(?:conmigo|con (?:nosotros|nosotras|migo)|with (?:me|us)))', FREE = '(?:de (?:compras|paseo|tiendas)|a (?:comprar|pasear|la tienda|las tiendas|la sastreria|la zapateria)|(?:haciendo|a hacer) (?:las |sus |unas )?compras|comprando|por su (?:lado|cuenta)|shopping|on their own|on an errand)';
const PLURAL_STAY = '(?:se (?:quedan|quedaron|han quedado|quedaran|quedaban)' + STILL_HERE + '|(?:ya )?se (?:fueron|han ido|marcharon|habian ido|iban|separaron|separan|separo|retiraron)' + NOT_WITH_ME + '|no (?:vienen|vinieron|venian|estan|estaban|andan|deben estar|debe estar|deberian estar|deberia estar)(?= *(?:$|,|y |aqui|ahi|con (?:nosotr[oa]s|idem|el|ella)|conmigo|en ))|(?:(?:se )?(?:van|va|fueron|fue|iban|iba|irian|salen|salieron|salio|estan|esta|estaban|estaba|andan|anda|siguen|sigue)|went|go|goes|gone|are|is|were|was|left to go|have gone|has gone) ' + FREE + NOT_WITH_ME + '|(?:tienen|tenian|tiene|tenia|disfrut\\p{L}*|have|has|had|enjoy\\p{L}*) (?:de )?(?:la|su|una|the|their|an?) (?:tarde|dia|noche|afternoon|day|evening)(?: libre| off)?' + NOT_WITH_ME + '|(?:stay|are staying)(?!\\p{L})' + STILL_HERE + '|(?:are not|aren\'?t|were not|weren\'?t|should not be|shouldn\'?t be|are no longer) (?:here|with (?:me|us)))';
const STAY = '(?:se (?:queda|quedo|ha quedado|quedara)(?!\\p{L})' + STILL_HERE + '|(?:no (?:viene|vino|me acompana|nos acompana|esta|anda)(?: aqui| conmigo| con (?:nosotros|idem))?)(?= *(?:,|$|y |porque|sino|ahora|hoy|aqui|en ))|(?:sigue|esta|estaba|espera|duerme) en (?:su |la |mi |nuestra )?casa|(?:ya )?se (?:fue|ha ido|marcho|habia ido)(?! conmigo| con (?:nosotros|migo))|(?:stays|stayed|is staying)' + STILL_HERE + '|(?:is not|isn\'?t|is no longer|was not|wasn\'?t) (?:here|with (?:me|us))|(?:is|stayed|waits) (?:at )?home|(?:went|has gone|had gone|already left) (?:home|away|back)?|(?:did not|didn\'?t|does not|doesn\'?t) come|' + 'PLURAL)'.replace('PLURAL', PLURAL_STAY);
const ORDER = /(?:^|, ?)(?:quedate|espera(?:me)? (?:aqui|en casa|en el cuarto)|ve(?:te)? a (?:tu |la )?casa|vuelve a casa|descansa(?: tu)?$|hasta (?:luego|manana|pronto|la vista)|nos vemos (?:luego|manana|despues)|stay (?:here|home|behind)|wait (?:here|at home)|go home|see you (?:later|tomorrow|soon))(?! conmigo| with me)/u;
const ALONE = /(?<!\p{L})(?<!no )(?:(?:voy|vuelvo|salgo|sigo|camino|bajo|subo|parto|viajo|me voy|continuo|regreso)(?: \p{L}+){0,4} (?:sol[oa]|a solas|por mi cuenta)|(?:estoy|vengo|ando) sol[oa]|i (?:go|leave|walk|head|set|am|travel|continue)(?: \p{L}+){0,4} (?:alone|on my own|by myself)|i'?m (?:alone|by myself))(?!\p{L})/u;

// A completed farewell followed by a new addressee is one action. "When they
// leave" orders the two beats here; it is not permission to act on any "when".
export function farewellSearch(text) {
  const t=fold(text).replace(/[*.,;!\s]+/gu,' ').trim();
  const goodbye=t.match(/^(?:(?:yo )?me despido de (ellas|ellos|las dos|las tres|los dos|los tres|todos|todas|las chicas|los chicos)|(?:i )?say goodbye to (them|both of them|all three|the girls|the guys)) (.+)$/u);
  if(!goodbye)return null;
  const group=goodbye[1]||goodbye[2];
  const then=goodbye[3].replace(/^(?:y |and )?(?:(?:luego|despues|entonces|then) )?(?:(?:cuando|una vez que|en cuanto) (?:se van|se marchan|se hayan ido|se alejan)(?: a los banos)? |(?:when|once|after) they (?:leave|are gone|walk away) )?/u,'');
  const seek=then.replace(/ (?:a solas|en privado|alone|in private)$/u,'').match(/^(?:(?:yo )?(?:busco a|voy a buscar a|me acerco a|hablo con|voy a hablar con|voy a ver a)|(?:i )?(?:look for|go (?:to )?find|find|approach|talk to|go (?:to )?talk to|speak to)) ([\p{L}'’-]+(?: [\p{L}'’-]+)?)$/u);
  if(!seek||/\b(?:para|con|sin|and|y|si|if|or|o|el|la|un|una|the|my|mi|su)\b/u.test(seek[1]))return null;
  return {name:seek[1],count:/dos|both/u.test(group)?2:/tres|three/u.test(group)?3:null};
}

// Resolve only the active group. Bystanders and the person being sought do not leave.
export function farewellGroup(state,people,target,count) {
  const others=people.filter(n=>n.met&&!n.unnamed&&!n.shopKind&&n.id!==target);
  const group=others.filter(n=>n.status==='companion'||n.id===state.history.focus);
  return group.length>=2&&(!count||count===group.length)?group:[];
}

// "Didi y Merit se fueron" is said of each of them.
function eachOf(c, people) {
  const all = people.flatMap(called).sort((a, b) => b.length - a.length); if (all.length < 2) return [c];
  const N = '(?:' + all.map(esc).join('|') + ')', list = new RegExp(START + N + WORD + '(?:(?:, (?:y |and |a )?| (?:y|e|and)(?: a)? )' + N + WORD + ')+', 'u').exec(c);
  if (!list) return [c];
  return [...new Set(list[0].match(new RegExp(START + N + WORD, 'gu')))].map(x => c.slice(0, list.index) + x + c.slice(list.index + list[0].length));
}
// "Nell y yo regresamos solos", "solo estamos Nell y yo": whoever travels along and is not named is not here.
const WISH = /(?<!\p{L})(?:quier\p{L}*|quisiera|necesit\p{L}*|pued\p{L}*|podemos|podria\p{L}*|want|wish|need|can|could|would)(?!\p{L})/u;
function onlyWith(c, people, note) {
  if (!note && WISH.test(c)) return null;
  const named = people.filter(n => new RegExp(nameRe(n), 'u').test(c)); if (!named.length) return null;
  const N = '(?:' + named.flatMap(called).sort((a, b) => b.length - a.length).map(esc).join('|') + ')', L = START + N + WORD + '(?:(?:, | (?:y|e|and) )' + N + WORD + ')*', GO = '(?:regres|volv|vuelv|vamos|fuimos|ibamos|estamos|estabamos|salimos|seguimos|caminamos|viajamos|partimos|quedamos|go|went|walk|return|head|are|were|leave|left|travel|come|came)\\p{L}*';
  const only = new RegExp('(?<!\\p{L})(?:solo|solamente|nada mas|unicamente|just|only)(?: (?:estamos|vamos|regresamos|volvemos|somos|quedamos|deberiamos (?:estar|ir)|a|me and|with))? ' + L + ' (?:y yo|conmigo|and (?:i|me|myself))(?!\\p{L})|(?:' + L + ' (?:y yo|and (?:i|me))|(?:yo y|(?:me|i) and) ' + L + ')(?: (?!no )\\p{L}+){0,2} ' + GO + '(?: \\p{L}+){0,6} (?:sol[oa]s|a solas|alone|by ourselves)(?!\\p{L})' + (note ? '|(?:' + GO + '|estoy|estaba|iba|voy)(?: \\p{L}+){0,3} (?:sol[oa]s?|a solas|alone) (?:con|with) ' + L : ''), 'u');
  return only.test(c) ? people.filter(n => n.status === 'companion' && !named.includes(n)) : null;
}
// A correction may come as a question or with a condition: "¿por qué Didi sigue aquí si se fue de compras?"
const CORRECTS = /(?<!\p{L})(?:no que|se supon\p{L}*|deb\p{L}*|pero|aun|todavia|sigue\p{L}*|por que|why|suppos\p{L}*|should\p{L}*|still|but|wasn'?t|weren'?t)(?!\p{L})/u;
const PULL = /(?<!\p{L})(?:separ(?:a|ar|alas|alos|arlas|arlos|e)|saca(?:r)?|quita(?:r)?|aparta(?:r)?|separate|split|take|remove)(?!\p{L})/u;
// People the player leaves behind, or says are not here. `focus` is who they were talking to.
export function leavesBehind(text, people, focus, { note = false } = {}) {
  const out = new Map(), quoted = [...String(text || '').matchAll(QUOTES)].flatMap(m => clauses(m[0]));
  const said = note ? fold(text).replace(/[^.!?¿\n]*\?/gu, q => CORRECTS.test(q) && !/(?<!\p{L})(?:donde|where)(?!\p{L})/u.test(q) ? q.slice(0, -1) + '.' : ' ') : text;
  for (const whole of clauses(said)) {
    const rest = onlyWith(whole, people, note); if (rest) for (const n of rest) out.set(n.id, n);
    // "Separa a Didi y a Merit del grupo": apart for now, never dismissed.
    if (note && PULL.test(whole) && /(?<!\p{L})(?:grupo|party|group|escena|scene|de (?:mi|nosotros)|from (?:me|us))(?!\p{L})/u.test(whole)) for (const n of people) if (n.status === 'companion' && new RegExp(nameRe(n), 'u').test(whole)) out.set(n.id, n);
  }
  for (const c of clauses(said).flatMap(c => eachOf(c, people))) {
    // "Why is Didi still here?"
    if (note && /(?<!\p{L})(?:por que|why)(?!\p{L})/u.test(c)) for (const n of people) if (new RegExp('(?:' + nameRe(n) + ' (?:todavia |aun |still )?|(?:is|are) ' + nameRe(n) + ' still )(?:(?:siguen?|estan?|aparecen?|is|are|shows? up) )?(?:still )?(?:aqui|ahi|present\\p{L}*|con nosotr[oa]s|here|with us)', 'u').test(c)) out.set(n.id, n);
    if (!note && UNSURE.test(c)) continue;
    const named = people.filter(n => new RegExp(nameRe(n), 'u').test(c));
    for (const n of named) {
      const N = nameRe(n);
      if (new RegExp('(?<!\\p{L})(?<!no )(?:dejo|dejamos|dejando) a ' + N + '(?= *$| (?:en (?!(?:la cama|el suelo|la silla|la mesa|paz))|con |de compras|comprando|atras|alli|alla|aqui|durmiendo|dormid|descansando|y ))|(?<!\\p{L})(?:i |we )?(?:leave|left|leaving) ' + N + '(?= *$| (?:at|in|with|behind|sleeping|asleep|there|here|and ))|(?:me despido|nos despedimos|me separo) de ' + N + '|say(?:ing)? goodbye to ' + N + '|part ways with ' + N + '|(?:salgo|voy|sigo|parto|camino|vuelvo|go|leave|walk|head)(?: \\p{L}+){0,4} (?:sin|without) ' + N + '|' + N + '(?: ya)? ' + STAY, 'u').test(c)) out.set(n.id, n);
      else if (new RegExp(N, 'u').test(c.slice(0, 40)) && ORDER.test(c)) out.set(n.id, n);
    }
    // "go home" is the player going home; «quédate aquí», or anything said aloud, is told to somebody.
    if (!named.length && ORDER.test(c) && (quoted.includes(c) || /(?<!\p{L})(?:quedate|esperame|vete)(?!\p{L})/u.test(c))) { const n = people.find(x => x.id === focus); if (n) out.set(n.id, n); }
    if (ALONE.test(c)) for (const n of people.filter(x => x.status === 'companion' && !named.includes(x))) out.set(n.id, n);
  }
  return [...out.values()];
}
// People the player calls, fetches or speaks to by name: the player knows who is in front of them.
export function callsBack(text, people, { spoken = false } = {}) {
  const raw = fold(text), each = clauses(text).flatMap(c => eachOf(c, people));
  if(eveningMeeting(text,0)!==null&&!/\b(?:llamo|llamar|busco|buscarlos|call for|send for|fetch|pick up)\b/u.test(raw))return [];
  return people.filter(n => {
    const N = nameRe(n);
    if (new RegExp(N + '(?: ya)? ' + STAY + '|(?:sin|without) ' + N, 'u').test(raw)) return false;
    return new RegExp('(?:^|["“«¡¿.!?*(\\n]) *(?:oye |hey |hola |amor |buenos dias |hello |hi )?' + N + ' *[,!?:]|, ' + N + ' *[.!?"”»]', 'u').test(raw)
      || !spoken && each.some(c => !UNSURE.test(c) && !/(?<!\p{L})(?:manana|tomorrow)(?!\p{L})/u.test(c) && new RegExp('(?<!\\p{L})(?:busco a|a buscar a|llamo a|mando (?:a )?llamar a|recojo a|despierto a|abrazo a|beso a|me (?:reuno|encuentro) con|(?:vuelvo|regreso) (?:con|a donde esta|junto a)|(?:voy|vamos|salgo|salimos|camino|viajo|parto)(?: \\p{L}+){0,5} con|visito a|voy (?:a ver )?a(?: donde)?|fetch|pick up|wake|call for|send for|meet|visit|go (?:back )?to|return to|(?:go|walk|leave|travel)(?: \\p{L}+){0,5} with) ' + N + '|' + N + ' (?:vuelve|regresa|llega|viene|me acompana|nos acompana|(?:si )?esta (?:aqui|conmigo)|sigue (?:aqui|conmigo)|comes|arrives|joins|returns|is (?:here|with me))', 'u').test(c));
  });
}
// Somebody who takes their leave in the DM's own prose, and does nothing more afterwards.
const PARTS = /(?<!\p{L})(?:se (?:marcha|va|retira|vuelve|regresa) (?:a|hacia|para) (?:su |la )?casa|(?:vuelve|regresa) a (?:su |la )?casa|se queda (?:en casa|atras)|se marcha(?= *(?:$|,|y |sin ))|se despide y (?:se (?:va|marcha|aleja|retira)|sale)|goes (?:back )?home|heads home|stays (?:behind|home)|takes (?:her|his|their) leave|leaves for home|says goodbye and (?:leaves|goes))(?! (?:contigo|con ustedes|with you))/u;
export function partsInProse(narration, people) {
  const said = fold(String(narration || '').replace(QUOTES, m => ' '.repeat(m.length))), bits = said.match(/[^.!?\n]+[.!?\n]*/gu) || [];
  let who = null, gone = null;
  for (const b of bits) {
    const named = people.filter(n => new RegExp(nameRe(n), 'u').test(b));
    if (named.length === 1) { if (gone === named[0]) gone = null; who = named[0]; } else if (named.length > 1) who = null;
    if (who && PARTS.test(b) && !/(?<!\p{L})(?:contigo|with you|si |if |podria|quiere|could|wants)(?!\p{L})/u.test(b)) gone = who;
  }
  return gone ? [gone] : [];
}

// Away: a companion keeps their place in the party and is simply not here. Hired people return at their hour; the
// others when they are called, spoken to, or found where they stayed.
export function sendAway(state, people, spot = null, text = '') {
  // Hired or not, whoever leaves with others comes back with them, not on a shift of their own.
  const together = people.length > 1, appointment=eveningMeeting(text,state.time.elapsedMinutes);
  for (const n of people) {
    if (n.status === 'companion') state.npcs[n.id].offDuty = { until: appointment??returnAt('', state.time.elapsedMinutes), placeId: state.location.placeId, ...(n.service && !together && appointment===null ? {} : { stays: true }), ...(appointment!==null?{appointment:true}:{}), ...(spot ? { spot } : {}) };
    else state.history.sceneApart = [...new Set([...(state.history.sceneApart || []), n.id])];
    if (state.history.focus === n.id) { state.history.focus = null; state.history.lastExchange = null; }
  }
}
export function bringBack(state, people) {
  const ids = people.map(n => n.id);
  for (const id of ids) delete state.npcs[id].offDuty;
  if (state.history.sceneApart?.length) state.history.sceneApart = state.history.sceneApart.filter(id => !ids.includes(id));
}

// How whoever is here is doing, from how long nobody has turned to them.
export function moodOf(state, n) {
  if (state.history.focus === n.id) return 'with the player';
  const waited = state.history.turns - (n.voiceTurn ?? state.history.turns);
  return waited >= 8 ? 'impatient: ignored for a while, about to do something about it' : waited >= 4 ? 'waiting for a way into the talk' : 'here, listening';
}
export function castOf(state, here, { text = '', name = n => n.name.en, where = () => '' } = {}) {
  const ids = new Set(here.map(n => n.id)), t = fold(text + ' ' + (state.history.lastExchange?.reply || '') + ' ' + state.history.recent.slice(-3).map(r => r.text || r.summary || '').join(' '));
  const away = Object.values(state.npcs).filter(n => n.met && !n.unnamed && !ids.has(n.id) && (n.status === 'companion' || new RegExp(nameRe(n), 'u').test(t))).slice(0, 5);
  return { here: here.slice(0, 6).map(n => ({ name: name(n), state: moodOf(state, n) })), ...(away.length ? { away: away.map(n => ({ name: name(n), where: n.offDuty ? (n.offDuty.appointment?'away until the agreed evening meeting; not here before that time':'stayed behind') : where(n) || 'elsewhere' })) } : {}),
    rule: 'Only those here speak, act or can be touched. Those away may be mentioned or missed, never heard, seen or quoted, and do not arrive on their own.' };
}

// ---- The check on what the DM wrote.
export function absentVoice(narration, ctx) {
  if (!ctx?.absent?.length) return null;
  const first = s => fold(s).split(/\s+/u)[0], here = new Set((ctx.npcs || []).map(n => first(n.name)));
  for (const q of quoteNames(narration)) { const p = ctx.absent.find(a => !here.has(first(q.name)) && a.names.some(n => fold(n) === fold(q.name) || first(n) === first(q.name))); if (p) return p; }
  const script = ctx.absent.find(a => !here.has(first(a.names[0])) && new RegExp('(?:^|\\n)[ *_]*(?:' + [...new Set(a.names.flatMap(n => [fold(n), first(n)]))].map(esc).join('|') + ')[ *_]*: *["“«—]', 'u').test(fold(narration)));
  if (script) return script;
  const hit = absentActs(narration, { absent: ctx.absent, present: (ctx.npcs || []).map(n => n.name) }, ctx.language)[0];
  return hit ? ctx.absent.find(a => a.id === hit.npc) : null;
}
// Takes out only the sentences that belong to somebody who is not here. Null when nothing worth reading is left.
export function withoutAbsent(narration, ctx) {
  let bits = String(narration).match(/(?:"[^"\n]*"|“[^”\n]*”|«[^»\n]*»|[^.!?…\n"“«])+[.!?…]*[ \t]*\n*|[\n"“«.!?…]/gu) || [];
  const before = bits.length;
  bits = bits.filter((b, i) => !(absentVoice(b, ctx) || i && absentVoice(bits[i - 1] + b, ctx) && !absentVoice(bits[i - 1], ctx)));
  const text = bits.join('').replace(/\n{3,}/gu, '\n\n').trim();
  return bits.length < before && text.length >= 40 && !absentVoice(text, ctx) ? text : null;
}
