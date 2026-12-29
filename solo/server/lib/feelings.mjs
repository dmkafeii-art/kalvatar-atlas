// What this person feels now, apart from how much they love. Somebody can love the player and be angry with them, want
// them and not want a relationship, need an evening alone without anything being over. Kept as a few facts per person:
// what happened (a hurt, jealousy, a need for room), whether it was talked about, which gestures were really shared and
// when each was the first. A pending matter lives in relationship.grievances, a field every save already had and nobody
// used; trust, respect, affection, the bond and the days shared stay where they were. All of it comes from what was lived in the scene; no dice, no model call, and nothing here
// decides for the player. The act of an intimate scene is never recorded.
import { STYLES } from './affection.mjs';
import { aboutElsewhere, nfc } from './fiction.mjs';

const fold = s => nfc(s).normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();
const word = (body, flags = 'u') => new RegExp('(?<!\\p{L})(?:' + body + ')(?!\\p{L})', flags);
export const MOODS = Object.freeze(['hurt', 'jealous', 'space']);
export const GESTURES = Object.freeze(['hands', 'embrace', 'kiss', 'dance', 'walk', 'meal']);
const CAUSES = ['words', 'trust', 'other'];
const STEPS = 6, COOLS = { hurt: 5, jealous: 3, space: 1 };
// Some come round at the first honest word; for others it has to be said, and then slept on.
const SLOW = ['proud', 'reserved', 'intense'];

const own = n => (n.feelings ??= {});
const pending = n => (n?.relationship?.grievances || []).findLast?.(g => g && MOODS.includes(g.kind)) || null;
const setPending = (n, m) => { n.relationship.grievances = [...(n.relationship.grievances || []).filter(g => !MOODS.includes(g?.kind)), ...(m ? [m] : [])].slice(-10); };
export const moodOf = (n, day) => { const m = pending(n); return m && day >= m.day && day - m.day < COOLS[m.kind] ? m : null; };
// Closeness waits while something is unsaid, or they have asked for room. Their limit counts as much as the player's.
export const needsRoom = (n, day) => { const m = moodOf(n, day); return Boolean(m && (m.kind === 'space' || m.kind === 'hurt' && !m.heard)); };
function feel(n, kind, cause, day, by) {
  const now = moodOf(n, day);
  if (now?.kind === kind && now.day === day || now?.kind === 'hurt' && kind === 'jealous') return false;
  setPending(n, { kind, cause, day, ...(by ? { by } : {}) });
  return true;
}
function settle(n, day) { const m = pending(n); if (!m) return; setPending(n, null); if (m.kind !== 'space') own(n).mended = { kind: m.kind, day }; }

// ---- What the player says, to this person, before the reply is told.
const HARSH = word("callate(?: ya)?|cierra la boca|te odio|(?:que )?me das asco|no me importas(?: nada)?|no te soporto|(?:eres|sos) (?:un[ao]? )?(?:idiota|inutil|estupid[oa]|imbecil|estorbo|carga|tont[oa]|mentiros[oa]|patetic[oa])|no sirves para nada|largate|vete al (?:diablo|carajo|infierno)|shut up|i hate you|you disgust me|i don'?t care about you|i can'?t stand you|you(?:'re| are) (?:an? )?(?:idiot|useless|stupid|burden|liar|pathetic|fool)|get lost|go to hell");
const IN_JEST = word("jaja\\p{L}*|haha\\p{L}*|en broma|bromeo|bromeando|riend\\p{L}*|(?:me )?rio|sonri\\p{L}*|guin\\p{L}*|joking|kidding|laugh\\p{L}*|grin\\p{L}*|smil\\p{L}*|wink\\p{L}*|teas\\p{L}*");
// Somebody else's words, told.
const REPORTED = word("(?:me|nos) (?:decia|dijo|gritaba)|(?:decia|dijo)|(?:used to|would) (?:say|tell)|(?:he|she|they|father|mother) (?:said|told)");
const REASSURES = word("(?:solo|unicamente) (?:tu|te (?:quiero|amo|veo) a ti)|eres tu a quien|no (?:hay|existe) nadie mas|no significa nada|te (?:quiero|amo|elijo) a ti|te elijo|te quiero|te amo|it'?s you|only you|there(?:'s| is) no ?(?:body|one) else|it (?:means|meant) nothing|i choose you|i love you");
const FLIRTS = word("(?:le|la|lo|te) (?:beso|acaricio|coqueteo|seduzco|abrazo por la cintura|susurro al oido)|(?:un|otro) beso|coquete(?:o|ando)|te deseo|me gustas(?: mucho)?|eres (?:hermos|precios|bell|guap)[oa]|(?:i )?(?:kiss|flirt with|caress|seduce) (?:her|him|them|you)|i want you|you(?:'re| are) (?:beautiful|gorgeous|lovely)|steal a kiss");
// `person`: whom the line is for. `witnesses`: the player's partners who are here and are not that person.
export function hearLine(state, { text, person, witnesses = [], held = [], day, nature, willing = true }) {
  const t = fold(text), out = [];
  if (!t.trim() || !willing) return out;
  const at = HARSH.exec(t);
  if (person && at && !IN_JEST.test(t) && !REPORTED.test(t) && !/(?<!\p{L})(?:no|not|nunca|never)(?: \p{L}+)? ?$/u.test(t.slice(0, at.index)) && !aboutElsewhere(nfc(text), at.index, at[0].length)) { if (feel(person, 'hurt', 'words', day)) out.push('hurt'); }
  else if (person) {
    const m = moodOf(person, day), kind = nature(person);
    if (m && (held.includes('sorry') || m.kind === 'jealous' && REASSURES.test(t))) {
      // Heard at once; settled at once, or the next day, by who they are.
      if (m.heard ? m.heard < day || !SLOW.includes(kind) : !SLOW.includes(kind)) { settle(person, day); out.push('mended'); }
      else if (!m.heard) { setPending(person, { ...m, heard: day }); out.push('heard'); }
    }
  }
  const f = FLIRTS.exec(t);
  if (person && f && !aboutElsewhere(nfc(text), f.index, f[0].length)) for (const w of witnesses) if (w.id !== person.id && feel(w, 'jealous', 'other', day, person.id)) out.push('jealous');
  return out;
}

// ---- What was really shared, read from the final prose (after gate.mjs) and the player's own act.
const DONE = {
  kiss: { es: "(?:te|le|la|lo|se|nos) bes(?:a|o|an|amos|aste)(?: \\p{L}+)?|un beso|sus labios (?:encuentran|rozan)", en: "kiss(?:es)? (?:you|her|him|them|your|back)|(?:you|we) kiss|a kiss|(?:her|his|their) lips (?:find|brush|meet)" },
  embrace: { es: "(?:te|le|la|lo|se|nos) abraz(?:a|o|an|amos)|entre (?:sus|tus|mis) brazos|apoya la (?:cabeza|frente) en tu", en: "(?:hugs?|embraces?|holds) (?:you|her|him|them)|(?:her|his|their|your) arms around|rests (?:her|his|their) (?:head|forehead) (?:on|against) your" },
  hands: { es: "(?:te|le) tom(?:a|o) (?:de )?la mano|entrelaza\\p{L}*|(?:te|le) (?:coge|agarra|aprieta) la mano|de la mano", en: "(?:takes?|holds?|squeezes?) (?:your|her|his|their) hand|hand in hand|laces? (?:her|his|their) fingers" },
  dance: { es: "bail(?:a|an|amos|as) (?:contigo|juntos|juntas|con \\p{L}+)|bailamos|te saca a bailar", en: "(?:dances?|dancing) with (?:you|her|him|them)|(?:you|we) dance" },
  walk: { es: "(?:pasean|paseamos|caminan|caminamos) (?:juntos|juntas|del brazo|de la mano|sin prisa)", en: "(?:you|we) (?:walk|stroll) (?:together|arm in arm|hand in hand)" },
  meal: { es: "(?:cenan|cenamos|comen|comemos|desayunan|desayunamos) (?:juntos|juntas)", en: "(?:you|we) (?:eat|have dinner|have breakfast|dine) together" },
};
const RULES = Object.fromEntries(Object.entries(DONE).map(([k, v]) => [k, { es: word(v.es, 'gu'), en: word(v.en, 'gu') }]));
const HEDGED = word("no|sin|casi|nunca|si|quiere|quisiera|podria|querria|antes de|a punto de|como si|not|never|almost|without|if|would|could|wants? to|about to|as if|before");
export function gesturesIn(text, lang) {
  const out = new Set();
  // Quotes are what people say; what they do is outside them.
  for (const raw of nfc(text).replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/gu, ' . ').split(/[.!?…\n;]+/u)) {
    const s = fold(raw).trim(); if (!s) continue;
    for (const [k, re] of Object.entries(RULES)) for (const m of s.matchAll(re[lang === 'es' ? 'es' : 'en'])) {
      if (!HEDGED.test(s.slice(Math.max(0, m.index - 28), m.index)) && !aboutElsewhere(s, m.index, m[0].length)) { out.add(k); break; }
    }
  }
  return [...out];
}
export function rememberGestures(n, kinds, { day, turn, place }) {
  if (!kinds.length) return;
  const f = own(n), shared = { ...(f.shared || {}) };
  for (const k of kinds) { const p = shared[k]; shared[k] = { first: p?.first ?? day, last: day, days: Math.min(999, (p?.days || 0) + Number(p?.last !== day)), ...(p ? p.turn && turn - p.turn <= 3 ? { turn: p.turn } : {} : { turn }) }; }
  f.shared = shared;
  const s = f.scene, same = s && s.place === place && turn - s.turn <= 3;
  f.scene = { place, turn, did: [...new Set([...(same ? s.did : []), ...kinds])] };
}
const placeKey = s => s.location.placeId + '/' + (s.location.siteId ?? '');
// After the reply: trust that broke in it hurts somebody who cares; what they offered is remembered; old moods pass.
export function settleFeelings(before, next, { person, partners = [], text = '', narration = '', lang, day, turn, quietly = false }) {
  for (const n of partners) {
    const was = before.npcs[n.id]?.relationship?.trust || 0, now = n.relationship?.trust || 0;
    if (now < was) feel(n, 'hurt', 'trust', day);
    if (pending(n) && !moodOf(n, day)) setPending(n, null);
  }
  if (person && !quietly) rememberGestures(person, [...new Set([...gesturesIn(narration, lang), ...gesturesIn(text, lang)])], { day, turn, place: placeKey(next) });
}
export function noteAct(n, key) { if (!key) return; const f = own(n); f.steps = [...(f.steps || []), key].slice(-STEPS); }
export const actsOf = n => n?.feelings?.steps || [];

// ---- What the DM is told. Short: it takes the place of a generic line, it does not add one.
const NAMES = { hands: 'holding hands', embrace: 'an embrace', kiss: 'a kiss', dance: 'a dance', walk: 'a walk together', meal: 'a meal together' };
const LINKS = { friend: b => b?.interactions >= 40 || b?.journeys >= 5 };
export function moodLine(state, n, day, nature) {
  const m = moodOf(n, day), s = STYLES[nature], f = n.feelings || {}, who = m?.by && state.npcs[m.by]?.name?.en;
  if (m?.kind === 'space') return 'They need room today and have the right to it: this person ' + s.space + '. Nothing is over; no flirting, no drama, and the player is not punished for it.';
  if (m) {
    const why = m.kind === 'jealous' ? 'they saw the player court ' + (who || 'somebody else') : m.cause === 'words' ? 'the player spoke to them harshly' : 'something the player did cost their trust';
    return 'They care for the player and are ' + (m.kind === 'jealous' ? 'jealous' : 'hurt') + ' (' + why + (day > m.day ? ', ' + (day - m.day === 1 ? 'yesterday' : day - m.day + ' days ago') : '') + '). Both are true at once. ' + (m.heard ? 'The player has said they are sorry; it was heard, and it is not all gone yet.' : 'How it shows: this person ' + s[m.kind] + '.') + ' They do not flirt over it, control the player, or threaten to leave.';
  }
  if (f.mended && day - f.mended.day <= 1 && day >= f.mended.day) return 'They made up ' + (f.mended.day === day ? 'today' : 'yesterday') + ' after ' + (f.mended.kind === 'jealous' ? 'jealousy' : 'a hurt') + ': a little careful, and closer for it. The matter is closed; nobody brings it back as a weapon.';
  return '';
}
// Attraction, trust, love, friendship, respect and commitment are different things, and people live in the gaps.
export function tiesOf(state, n, { stage, want }) {
  const r = n.relationship || {}, b = state.socialContinuity?.bonds?.[n.id], couple = ['together', 'engaged', 'married'].includes(stage), said = n.said?.love;
  const love = (r.affection || 0) >= 5 || couple && (r.affection || 0) >= 3, trust = r.trust || 0, drawn = want >= 2 || Boolean(n.feelings?.shared?.kiss), friends = LINKS.friend(b) && trust >= 2;
  if (love && trust < 1) return 'loves the player and does not yet trust them with everything';
  if (couple && !love) return 'is with the player and still finding out what this is';
  if (drawn && !couple && !love) return friends ? 'is the player’s friend first, drawn to them, and afraid of spoiling it' : 'is drawn to the player and has not decided that they want a relationship';
  if (love && !couple) return said ? 'loves the player, has heard it too, and nothing has been promised' : 'loves the player, and nobody has said it';
  if (love && (r.respect || 0) < 1) return 'loves the player, and is not sure of their judgment';
  if (couple && friends) return stage === 'together' ? 'is the player’s partner and also their friend: they can be silly, bored or busy together' : 'has promised the player a life, and is in no hurry to prove it';
  return '';
}
export function sceneLine(state, n, turn) {
  const s = n?.feelings?.scene, here = s && s.place === placeKey(state) && turn - s.turn <= 3 ? s.did : [], first = GESTURES.find(k => { const x = n?.feelings?.shared?.[k]; return x?.turn && x.first === x.last && turn - x.turn <= 2 && k !== 'hands'; });
  return [first ? 'That was their first ' + first + '; it is not an ordinary one, and this person knows it.' : '', here.length ? 'Already shared in this scene: ' + here.map(k => NAMES[k]).join(', ') + '. Go on from there, in the same place and company; do not offer it again as if it were new.' : ''].filter(Boolean).join(' ');
}

export function validateFeelings(n, fail) {
  const f = n.feelings, g = n.relationship?.grievances, day = v => Number.isInteger(v) && v >= 0 && v <= 1e7, bad = () => fail('npc feelings');
  if (Array.isArray(g) && g.some(m => !m || typeof m !== 'object' || !MOODS.includes(m.kind) || !CAUSES.includes(m.cause) || !day(m.day) || m.heard != null && (!day(m.heard) || m.heard < m.day) || m.by != null && (typeof m.by !== 'string' || m.by.length > 120) || Object.keys(m).some(k => !['kind', 'cause', 'day', 'heard', 'by'].includes(k)))) bad();
  if (f == null) return;
  if (typeof f !== 'object' || Array.isArray(f) || !n.saveLocal || Object.keys(f).some(k => !['mended', 'shared', 'scene', 'steps'].includes(k))) bad();
  const d = f.mended, s = f.scene;
  if (d != null && (!['hurt', 'jealous'].includes(d.kind) || !day(d.day) || Object.keys(d).length !== 2)) bad();
  if (f.shared != null && (typeof f.shared !== 'object' || Array.isArray(f.shared) || Object.entries(f.shared).some(([k, x]) => !GESTURES.includes(k) || !x || !day(x.first) || !day(x.last) || x.last < x.first || !Number.isInteger(x.days) || x.days < 1 || x.days > 999 || x.turn != null && !day(x.turn) || Object.keys(x).some(y => !['first', 'last', 'days', 'turn'].includes(y))))) bad();
  if (s != null && (typeof s.place !== 'string' || s.place.length > 160 || !day(s.turn) || !Array.isArray(s.did) || s.did.length > GESTURES.length || s.did.some(k => !GESTURES.includes(k)) || Object.keys(s).length !== 3)) bad();
  if (f.steps != null && (!Array.isArray(f.steps) || f.steps.length > STEPS || f.steps.some(k => typeof k !== 'string' || !/^[a-z]{4,10}:[po]\d$/u.test(k)))) bad();
}
// Being asked for room when something hurts and is pressed: the ones who need silence take it, instead of the player
// having to guess.
export function takeSpace(n, day, nature, pressed) {
  const m = moodOf(n, day);
  if (!pressed || !m || m.kind !== 'hurt' || m.heard || !['shy', 'reserved', 'proud', 'intense', 'tender'].includes(nature)) return false;
  setPending(n, { kind: 'space', cause: m.cause, day });
  return true;
}
