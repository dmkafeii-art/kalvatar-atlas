// Who is in the scene, who is not, and how whoever is here feels about being kept waiting. Hidden from the player.
// The engine owns it: the player's own words send somebody away or bring them back, a goodbye told by the DM counts,
// and nobody who is away can be quoted, heard or seen. No model call, no fixed names.
import { fold, quoteNames } from './continuity.mjs';
import { returnAt } from './off-duty.mjs';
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
const STAY = '(?:se (?:queda|quedo|ha quedado|quedara)' + STILL_HERE + '|(?:no (?:viene|vino|me acompana|nos acompana|esta|anda)(?: aqui| conmigo| con (?:nosotros|idem))?)(?= *(?:,|$|y |porque|sino|ahora|hoy|aqui|en ))|(?:sigue|esta|estaba|espera|duerme) en (?:su |la |mi |nuestra )?casa|(?:ya )?se (?:fue|ha ido|marcho|habia ido)(?! conmigo| con (?:nosotros|migo))|(?:stays|stayed|is staying)' + STILL_HERE + '|(?:is not|isn\'?t|is no longer|was not|wasn\'?t) (?:here|with (?:me|us))|(?:is|stayed|waits) (?:at )?home|(?:went|has gone|had gone|already left) (?:home|away|back)?|(?:did not|didn\'?t|does not|doesn\'?t) come)';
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

// People the player leaves behind, or says are not here. `focus` is who they were talking to.
export function leavesBehind(text, people, focus) {
  const out = new Map(), quoted = [...String(text || '').matchAll(QUOTES)].flatMap(m => clauses(m[0]));
  for (const c of clauses(text)) {
    if (UNSURE.test(c)) continue;
    const named = people.filter(n => new RegExp(nameRe(n), 'u').test(c));
    for (const n of named) {
      const N = nameRe(n);
      if (new RegExp('(?<!\\p{L})(?<!no )(?:dejo|dejamos|dejando) a ' + N + '(?= *$| (?:en (?!(?:la cama|el suelo|la silla|la mesa|paz))|con |atras|alli|alla|aqui|durmiendo|dormid|descansando|y ))|(?<!\\p{L})(?:i |we )?(?:leave|left|leaving) ' + N + '(?= *$| (?:at|in|with|behind|sleeping|asleep|there|here|and ))|(?:me despido|nos despedimos|me separo) de ' + N + '|say(?:ing)? goodbye to ' + N + '|part ways with ' + N + '|(?:salgo|voy|sigo|parto|camino|vuelvo|go|leave|walk|head)(?: \\p{L}+){0,4} (?:sin|without) ' + N + '|' + N + '(?: ya)? ' + STAY, 'u').test(c)) out.set(n.id, n);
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
  const raw = fold(text);
  return people.filter(n => {
    const N = nameRe(n);
    if (new RegExp(N + '(?: ya)? ' + STAY + '|(?:sin|without) ' + N, 'u').test(raw)) return false;
    return new RegExp('(?:^|["“«¡¿.!?*(\\n]) *(?:oye |hey |hola |amor |buenos dias |hello |hi )?' + N + ' *[,!?:]|, ' + N + ' *[.!?"”»]', 'u').test(raw)
      || !spoken && clauses(text).some(c => !UNSURE.test(c) && new RegExp('(?<!\\p{L})(?:busco a|a buscar a|llamo a|mando (?:a )?llamar a|recojo a|despierto a|abrazo a|beso a|me (?:reuno|encuentro) con|(?:vuelvo|regreso) (?:con|a donde esta|junto a)|(?:voy|vamos|salgo|salimos|camino|viajo|parto)(?: \\p{L}+){0,5} con|visito a|voy (?:a ver )?a(?: donde)?|fetch|pick up|wake|call for|send for|meet|visit|go (?:back )?to|return to|(?:go|walk|leave|travel)(?: \\p{L}+){0,5} with) ' + N + '|' + N + ' (?:vuelve|regresa|llega|viene|me acompana|nos acompana|(?:si )?esta (?:aqui|conmigo)|sigue (?:aqui|conmigo)|comes|arrives|joins|returns|is (?:here|with me))', 'u').test(c));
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
export function sendAway(state, people, spot = null) {
  for (const n of people) {
    if (n.status === 'companion') state.npcs[n.id].offDuty = { until: returnAt('', state.time.elapsedMinutes), placeId: state.location.placeId, ...(n.service ? {} : { stays: true }), ...(spot ? { spot } : {}) };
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
  return { here: here.slice(0, 6).map(n => ({ name: name(n), state: moodOf(state, n) })), ...(away.length ? { away: away.map(n => ({ name: name(n), where: n.offDuty ? 'stayed behind' : where(n) || 'elsewhere' })) } : {}),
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
