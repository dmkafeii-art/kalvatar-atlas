// The one place that decides whether a private moment may begin, go on or close. Reproduced by Nova: in the street, "would
// you like to stay with me tonight?", a warm "yes, I would" and the model's own cue were enough to open one. They are not.
//
// A moment opens only when all of this is true at the same time, read from the save and from what was just said, never
// from the model's cue, a bond, a roll, charm or how anybody looks:
//   the place    relationshipSetting is private-two: a real interior, the two of them and nobody else
//   the people   both adults, romance on and private, the bond not ended, nobody asking for room
//   the player   wants it in this very line: an act or an invitation, not a question about the evening
//   the other    agrees in this very reply, in their own words or by their own act, and says no "not yet"
// It goes on while the first two hold and neither says no. It closes on the player's own fade, or when either stops.
import { relationshipSetting } from './scene-boundaries.mjs';
import { boldNow, bondOf, romancePossible, unwillingWords } from './romance.mjs';
import { asksToResume, refusesCloseness, tellsNow } from './intimate-voice.mjs';
import { needsRoom } from './feelings.mjs';
import { normalizeNarrative } from '../../character.mjs';

const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();
const word = body => new RegExp('(?<!\\p{L})(?:' + body + ')(?!\\p{L})', 'u');

export const privateForTwo = (state, present, inside) => relationshipSetting(state, present, inside) === 'private-two';
// Whether these two could have a private moment here, now. Being possible is not being agreed.
export function eligible(state, n, present, { inside, day }) {
  return Boolean(n && present.some(x => x.id === n.id) && privateForTwo(state, present, inside) && normalizeNarrative(state.preferences).romance === 'private'
    && romancePossible(state, n) && bondOf(state, n)?.stage !== 'ended' && !needsRoom(n, day));
}
// The moment already going on, if it still can: same place, still the two of them.
export function intimateWith(state, present, { inside, day }) {
  const h = state.history?.intimate, n = h && present.find(x => x.id === h.npc);
  if (!n || h.turn < state.history.turns - 2 || h.placeId !== state.location.placeId || h.siteId !== (state.location.siteId ?? null)) return null;
  return eligible(state, n, present, { inside, day }) ? n : null;
}

// ---- The player, in this line. A peck, a hug, a hand or "stay with me tonight" are affection, not this.
const REACHES = word("(?:l[aeo]s?|te|nos) (?:bes(?:o|amos)|acaricio|acariciamos|desabrocho|desvisto|atraigo|recorro)|bes(?:o|amos|andola|andolo|andote)|(?:me|nos) (?:dejo|dejamos) llevar|(?:l[aeo]|te) (?:llevo|tumbo|recuesto) (?:a|hasta|en|sobre) (?:la|mi|nuestra) cama|(?:i|we) (?:kiss|caress|undress|unbutton)|(?:i|we) (?:pull|draw|lead|carry) (?:her|him|them|you) (?:close|closer|against me|into my arms|to (?:the|my|our) bed)|kissing (?:her|him|them|you)");
const PECK = word("mejilla|frente|mano|manos|cabello|pelo|cabeza|nariz|buenas noches|despedida|cheek|forehead|hands?|hair|nose|good ?night|goodbye");
export function playerWants(text) {
  if (!text || refusesCloseness(text, { going: true }) || unwillingWords(text)) return false;
  if (boldNow(text) || asksToResume(text)) return true;
  return fold(text).replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu, ' . ').split(/(?<=[.!?;\n])/u).some(s => !/[?¿]/u.test(s) && REACHES.test(s) && !PECK.test(s) && tellsNow(s));
}
// ---- The other person, in this reply.
const AGREES = word("claro|ven(?: aqui)?|acercate|quedate|no pares|no te detengas|te deseo|te quiero (?:aqui|cerca|asi)|yo tambien (?:te deseo|quiero)|quiero (?:esto|estar contigo|que sigas|besarte)|por fin|besame|soy tuy[oa]|yes|come (?:here|closer)|closer|stay|don'?t stop|i want (?:you|this)|me too|kiss me|at last|i'?m yours");
const HOLDS_BACK = word("todavia no|aun no|ahora no|hoy no|esta noche no|no quiero|no puedo|no deberiamos|mejor no|hablemos (?:antes|primero)|necesito (?:tiempo|espacio|un momento)|espera(?:me)?|paremos|not (?:yet|now|tonight|here)|no,? (?:please|wait)|i (?:can'?t|don'?t want|shouldn'?t)|we shouldn'?t|let'?s (?:talk|wait|stop)|talk first|i need (?:time|space|a moment)|wait|stop");
const ACTS = word("(?:te|se) (?:bes[ae]|atrae|acerca a tu|desabrocha|lleva de la mano hacia)|te devuelve el beso|responde a(?:l| tu) beso|kisses you(?: back)?|(?:pulls|draws|leads) you|returns (?:the|your) kiss|unbuttons");
// The words that are theirs, by the attribution the reply itself gives.
export function wordsOf(narration, speech = [], speaker, id) {
  const quotes = String(narration || '').match(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu) || [], mine = new Set(speech.filter(q => q.npc === id).map(q => q.index));
  return quotes.filter((_, i) => mine.size ? mine.has(i) : speaker === id).join(' ');
}
const prose = narration => fold(narration).replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu, ' . ');
const DENIES = word("no (?:te|se) (?:besa|acerca|mueve)|se aparta|da un paso atras|niega con la cabeza|retira la mano|casi te besa|does ?n[o']t kiss|steps back|pulls away|shakes (?:her|his|their) head|turns away|almost kisses");
// Quotes a person says "no" to something else ("no, the lamp stays on") do not stop anything by themselves.
export const holdsBack = said => HOLDS_BACK.test(fold(said).replace(/’/gu, "'").replace(/no (?:pares|te detengas)|don'?t (?:stop|wait)|(?:ya )?no (?:quiero|puedo) (?:esperar|parar)|i can'?t (?:wait|stop)/gu, ' '));
export function otherAgrees({ narration, speech, speaker, id }) {
  const said = wordsOf(narration, speech, speaker, id), told = prose(narration);
  if (holdsBack(said) || DENIES.test(told)) return false;
  return AGREES.test(fold(said.normalize('NFC').replace(/(?<!\p{L})sí(?!\p{L})/giu, 'yes')).replace(/[¡!¿?.,"“”«»]/gu, ' ').replace(/\s+/gu, ' ')) || ACTS.test(told);
}
// What happens to the moment in this reply: 'open', 'go', 'stop' or null (nothing, and nothing is recorded).
export function momentStep(state, n, present, { inside, day, going, text, reply, invited = false }) {
  if (!eligible(state, n, present, { inside, day })) return going ? 'stop' : null;
  const said = wordsOf(reply.narration, reply.speech, reply.speaker, n.id);
  if (going) return refusesCloseness(text, { going: true }) || holdsBack(said) || DENIES.test(prose(reply.narration)) ? 'stop' : 'go';
  return (playerWants(text) || invited) && otherAgrees({ ...reply, id: n.id }) ? 'open' : null;
}
