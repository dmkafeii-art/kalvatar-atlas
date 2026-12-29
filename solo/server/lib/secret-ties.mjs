// What the player, as author of their own story, writes about people already in the save: notes on somebody they know,
// and something that is growing between two of them behind the player character's back. The save keeps the pair, how far
// it has gone and how often it has shown; the DM gets one small thing at a time and is told what must not be said yet.
// Save-local, never canon. No model call, no dice. Nobody under age, no published Atlas person, no relative.
import { normalizeNarrative } from '../../character.mjs';
import { isYoung, readsYoung, bondOf, isCouple, romanceLocked } from './romance.mjs';

export const NOTE_LIMIT = 800, NOTES_MAX = 40, TIES_MAX = 3;
export const TIE_STAGES = Object.freeze(['unnamed', 'named', 'secret', 'open']);
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const clean = (v, max) => { if (typeof v !== 'string' || v.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v)) throw new TypeError('Invalid note'); return v.trim(); };
const contactOf = (state, id) => (state.personalContacts || []).find(c => c.id === id);
const nameOf = (state, id, lang) => { const n = state.npcs[id]; return n ? n.name?.[lang] || n.name?.en : contactOf(state, id)?.name || ''; };

// ---- Notes on somebody already known. A personal connection has its own.
export const noteOf = (state, id) => state.npcNotes?.[id] || '';
export function editNote(state, input) {
  const id = input?.id, n = typeof id === 'string' && Object.hasOwn(state.npcs, id) ? state.npcs[id] : null;
  if (!n?.met || !n.saveLocal || contactOf(state, id)) throw new TypeError('Not somebody whose notes are kept here');
  const text = clean(input.text, NOTE_LIMIT), all = { ...(state.npcNotes || {}) };
  if (text) all[id] = text; else delete all[id];
  if (Object.keys(all).length > NOTES_MAX) throw new TypeError('Too many notes');
  if (Object.keys(all).length) state.npcNotes = all; else delete state.npcNotes;
}

// Correct the date of an existing stage without advancing the relationship.
export function editBondDate(state, input, today) {
  const { id, stage, since } = input || {};
  const n = typeof id === 'string' && Object.hasOwn(state.npcs, id) ? state.npcs[id] : null;
  const bond = n && bondOf(state, n);
  if (!isCouple(bond) || bond.stage !== stage || !int(since, 1, today)) throw new TypeError('Invalid relationship date');
  n.bond = { ...bond, since };
}

// ---- Between two of them.
// A person of this save, or a connection not found yet. Never someone young, published or related to the player.
export function canTie(state, id) {
  if (typeof id !== 'string') return false;
  if (Object.hasOwn(state.npcs, id)) { const n = state.npcs[id]; return Boolean(n.met && n.status !== 'gone' && !n.unnamed && !romanceLocked(state, n)); }
  const c = contactOf(state, id);
  return Boolean(c && c.kind !== 'family' && !isYoung(state, { id: c.id, name: c.name, role: c.role, memory: [] }) && !readsYoung(c.role, c.notes));
}
const allowed = state => { const p = normalizeNarrative(state.preferences); return p.romance !== 'off' && p.adultCharacter === true; };
export function editTie(state, input, { day }) {
  const list = [...(state.secretTies || [])];
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Invalid tie');
  const at = input.id == null ? -1 : list.findIndex(t => t.id === input.id);
  if (input.id != null && at < 0) throw new TypeError('Unknown tie');
  if (input.remove === true) { if (at < 0) throw new TypeError('Unknown tie'); list.splice(at, 1); }
  else {
    if (!TIE_STAGES.includes(input.stage) || typeof input.auto !== 'boolean') throw new TypeError('Invalid tie');
    if (at >= 0) { const t = list[at]; list[at] = { ...t, auto: input.auto, ...(t.stage === input.stage ? {} : { stage: input.stage, since: day, shown: 0 }) }; }
    else {
      if (!allowed(state) || list.length >= TIES_MAX || input.a === input.b || !canTie(state, input.a) || !canTie(state, input.b)) throw new TypeError('These two cannot be tied');
      const [a, b] = [input.a, input.b].sort();
      if (list.some(t => t.a === a && t.b === b)) throw new TypeError('Already tied');
      list.push({ id: 'tie:' + [1, 2, 3].find(n => !list.some(t => t.id === 'tie:' + n)), a, b, stage: input.stage, auto: input.auto, since: day, shown: 0 });
    }
  }
  if (list.length) state.secretTies = list; else delete state.secretTies;
}
export function validateSecretTies(state, fail) {
  // Somebody the save has let go of takes their note and their tie along; it is never an error.
  const known = id => typeof id === 'string' && (Object.hasOwn(state.npcs, id) || Boolean(contactOf(state, id)));
  if (state.npcNotes && typeof state.npcNotes === 'object') { for (const id of Object.keys(state.npcNotes)) if (!Object.hasOwn(state.npcs, id)) delete state.npcNotes[id]; if (!Object.keys(state.npcNotes).length) delete state.npcNotes; }
  if (Array.isArray(state.secretTies)) { state.secretTies = state.secretTies.filter(t => !t || known(t.a) && known(t.b)); if (!state.secretTies.length) delete state.secretTies; }
  const notes = state.npcNotes, ties = state.secretTies;
  if (notes != null && (typeof notes !== 'object' || Array.isArray(notes) || Object.keys(notes).length > NOTES_MAX || Object.entries(notes).some(([id, t]) => !Object.hasOwn(state.npcs, id) || typeof t !== 'string' || !t || t.length > NOTE_LIMIT))) fail('player notes');
  if (ties == null) return;
  if (!Array.isArray(ties) || !ties.length || ties.length > TIES_MAX || new Set(ties.map(t => t?.id)).size !== ties.length) fail('secret ties');
  for (const t of ties) if (!t || !/^tie:[1-3]$/u.test(t.id) || !known(t.a) || !known(t.b) || !(t.a < t.b) || !TIE_STAGES.includes(t.stage) || typeof t.auto !== 'boolean' || !int(t.since, 0, 1e7) || !int(t.shown, 0, 1e6) || t.turn != null && !int(t.turn, 0, 1e7) || t.told != null && !int(t.told, 0, 1e7)) fail('secret tie');
}
// Going back in time keeps what the player wrote, as with their connections. People who are no longer there drop out.
export function restoreTies(target, current) {
  const known = id => Object.hasOwn(target.npcs, id) || Boolean(contactOf(target, id));
  const notes = Object.fromEntries(Object.entries(current.npcNotes || {}).filter(([id]) => Object.hasOwn(target.npcs, id)));
  if (Object.keys(notes).length) target.npcNotes = notes; else delete target.npcNotes;
  const old = new Map((target.secretTies || []).map(t => [t.id + t.a + t.b, t])), ties = (current.secretTies || []).filter(t => known(t.a) && known(t.b)).map(t => { const o = old.get(t.id + t.a + t.b); return o ? { ...o, auto: t.auto } : { ...t }; });
  if (ties.length) target.secretTies = ties; else delete target.secretTies;
}

// ---- What the DM is told, one small thing at a time.
// both: the two are in the scene. one: only this one is, and the other is on their mind.
const SHOWS = {
  unnamed: {
    both: ['one looks a second too long, and blames the light', 'they reach for the same thing and both let go too fast', 'one asks the other something they already know, only to hear the answer', 'one stands on the street side without saying why', 'a joke between them leaves everybody else out, and they do not notice', 'one mends or straightens something of the other’s that was already fine'],
    one: ['mentions {o} for no reason, and changes the subject', 'defends {o} from something nobody said', 'loses the thread for a moment, looking the way {o} would come', 'asks, too casually, whether anybody has seen {o} today'],
  },
  named: {
    both: ['one is about to say it, and talks about the price of flour', 'they are careful not to touch, and it shows more than touching', 'one quietly asks the other for a word later', 'one is suddenly very polite to the other', 'they agree about everything, too quickly'],
    one: ['answers a question about {o} a little late', 'is kinder than usual to the player, like somebody who owes something', 'starts to tell the player something and asks about supper instead', 'keeps something small that belongs to {o}'],
  },
  secret: {
    both: ['they arrive separately, a minute apart, and greet each other as if it were the first time today', 'one finishes the other’s sentence, and both go quiet', 'one wears something that belongs to the other', 'they contradict each other about where they were, over nothing', 'a hand is withdrawn just in time, or almost'],
    one: ['has an explanation ready that nobody asked for', 'says the player’s name as if apologizing', 'smells of the soap {o} uses, or carries a thread of {o}’s scarf or coat', 'does not meet the player’s eyes when {o} is mentioned'],
  },
};
// Two who love each other and have nothing to hide: a life that goes on whether or not the player is looking.
const OPENLY = ['one hands the other what they were about to ask for', 'they disagree about something small, like people who will be having supper together', 'one finishes a story the other is telling, and gets it wrong on purpose', 'one is annoyed with the other today, and still keeps their seat', 'one has news for the other before anybody else', 'they are planning something that has nothing to do with the player', 'one touches the other’s sleeve in passing', 'one asks the other what they think before answering the player'];
const STATE = {
  unnamed: 'are drawn to each other and neither understands it: they call it gratitude, looking after someone, habit',
  named: 'want each other, each of them knows it now, and neither has said it, not even to the other',
  secret: 'have something between them and are hiding it from the player: do not assume a specific act or commitment. They are not cruel; they are afraid of losing somebody',
  open: 'love each other and the player knows',
};
const PACE = { unnamed: { shown: 4, days: 2 }, named: { shown: 4, days: 2 }, secret: { shown: 5, days: 3 } };
const seed = v => [...String(v)].reduce((n, c) => (n * 33 + c.codePointAt(0)) >>> 0, 5381);

// The rule for this reply, or null. calm: ordinary talk, nothing being settled, no danger, no private scene with the player.
export function tieRule(state, present, { lang = 'en', day = 1, calm = true, text = '' } = {}) {
  if (!allowed(state)) return null;
  const turn = state.history.turns + 1, here = new Set(present.map(n => n.id)), said = fold(text);
  const live = (state.secretTies || []).filter(t => (here.has(t.a) || here.has(t.b)) && canTie(state, t.a) && canTie(state, t.b));
  if (!live.length) return null;
  const t = live.sort((x, y) => Number(here.has(y.a) && here.has(y.b)) - Number(here.has(x.a) && here.has(x.b)) || (x.turn || 0) - (y.turn || 0))[0];
  const both = here.has(t.a) && here.has(t.b), lover = [t.a, t.b].find(id => state.npcs[id] && isCouple(bondOf(state, state.npcs[id])));
  const who = both ? null : here.has(t.a) ? t.a : t.b, name = id => nameOf(state, id, lang), other = who === t.a ? t.b : t.a;
  const young = present.some(n => isYoung(state, n)), asked = [t.a, t.b].some(id => { const w = fold(name(id)).split(/\s+/u)[0]; return w.length > 1 && !(id === who) && new RegExp('(?<!\\p{L})' + w.replace(/[^\p{L}]/gu, '') + '(?!\\p{L})', 'u').test(said); });
  const pair = name(t.a) + ' and ' + name(t.b), head = 'Between ' + pair + ', for the DM only: they ' + STATE[t.stage] + '.';
  if (t.stage === 'open') {
    if (!both && !asked) return null;
    // Neither is the player's partner: an ordinary couple, seen once in a while.
    if (!lover) {
      const due = calm && !young && both && (t.turn == null || turn - t.turn >= 5);
      return { id: t.id, signs: [name(t.a), name(t.b)], shows: due, text: head + ' They have their own habits, plans and quarrels, and do not consult the player about them.' + (due ? ' Answer the player first. Then, once and in passing, if it fits, use both first names in the small gesture: ' + OPENLY[(seed(t.id) + Math.floor(turn / 5)) % OPENLY.length] + '. No comment on it.' : '') + ' A hand or a kiss at most is shown.' };
    }
    return { id: t.id, text: head + ' It is no longer a secret: it can be spoken of, with whatever each feels (anger, jealousy, relief, tenderness), by who they are. What the three become is said between them in the scene, slowly, and never decided for the player. Between them a hand or a kiss at most is shown.' };
  }
  const law = ' Nobody names it, confesses it or explains it, the narration does not point at it, and the player character has not worked it out.';
  const rest = !calm || young;
  // The time has come and there is quiet: whoever owes the player the truth tells it, and leaves the answer to them.
  if (t.stage === 'secret' && t.auto && !rest && !both && who && (!lover || lover === who) && (t.turn == null || turn - t.turn >= 3) && t.shown >= PACE.secret.shown && day - t.since >= PACE.secret.days)
    return { id: t.id, confess: true, other: name(other), text: head + ' In this reply ' + name(who) + ' decides to tell the player, before they find out some other way. Answer the player first, briefly. It costs them: they begin badly, and say it plainly, with ' + name(other) + '’s name. No excuses, no speech. End there: never write how the player takes it.' };
  const due = !rest && (both || asked || (seed(t.id) + turn) % 2 === 0) && (t.turn == null || turn - t.turn >= (asked ? 2 : 4));
  if (!both && !due) return asked ? { id: t.id, text: head + law + ' If asked outright, ' + name(who) + ' dodges, badly; they do not swear to a lie.' } : null;
  const list = SHOWS[t.stage][both ? 'both' : 'one'], show = list[(seed(t.id) + t.shown) % list.length].replaceAll('{o}', name(other));
  return { id: t.id, signs: [name(t.a), name(t.b)], shows: due, text: head + law + (due ? ' Answer the player first. Then, once and in passing, if it fits, use both first names in the small gesture: ' + (both ? '' : name(who) + ' ') + show + '. Change it to suit who they are; no comment on it.' : ' Do not show it again in this reply.') + (t.stage === 'secret' && asked ? ' If asked outright, they dodge, badly; they do not swear to a lie.' : '') };
}
// After the reply was told. Returns the stage it moved to, or null.
export function settleTie(state, rule, { day, turn, narration = '' }) {
  const t = rule && (state.secretTies || []).find(x => x.id === rule.id);
  if (!t) return null;
  if (rule.confess) {
    t.turn = turn;
    const first = fold(rule.other).split(/\s+/u)[0];
    // Said out loud, with the name. If the DM held it back, it is tried again when there is quiet.
    const admission=fold(narration).split(/[.!?\n]/u).find(line=>line.includes(first)&&/\b(?:estoy enamorad[ao]|siento algo|la quiero|le quiero|lo quiero|nos besamos|hay algo entre|estamos junt[ao]s|me gusta |i love|i have feelings|i['’]m in love|we kissed|we['’]re together|something between|i['’]ve been seeing)\b/u.test(line));
    if(admission&&/\b(?:me gusta|i love)\b/u.test(admission)&&!['me gusta ','i love '].some(p=>admission.includes(p+first)))return null;
    if(!admission||/\b(?:no|not|never|nunca|don[’']t)\b/u.test(admission))return null;
    if (!first || !new RegExp('(?<!\\p{L})' + first.replace(/[^\p{L}]/gu, '') + '(?!\\p{L})', 'u').test(admission)) return null;
    Object.assign(t, { stage: 'open', since: day, shown: 0, turn, told: day });
    return 'open';
  }
  if (!rule.shows) return null;
  t.turn = turn; // Space attempted cues too, even if the narrator skipped one.
  // A prompt is not a witnessed moment. Require the pair in the same
  // short passage and a perceptible cue, not merely a cast list.
  const names=rule.signs?.map(name=>fold(name).match(/[\p{L}]+/u)?.[0]);
  if(!names||new Set(names).size!==2||!fold(narration).split(/\n+/u).some(line=>{
    const words=new Set(line.match(/[\p{L}]+/gu));
    return names.every(n=>words.has(n))&&/\b(?:mir|ojos|sonri|ris|roj|rubi|mano|toc|roz|call|baj|voz|silenc|brom|pregunt|susurr|apart|acerc|enderez|look|glanc|watch|smil|laugh|blush|hand|touch|brush|quiet|eyes|joke|ask|whisper|turn|lean|straighten)/u.test(line);
  }))return null;
  t.shown++;
  const pace = PACE[t.stage];
  if (t.auto && t.stage !== 'secret' && t.shown >= pace.shown && day - t.since >= pace.days) { Object.assign(t, { stage: TIE_STAGES[TIE_STAGES.indexOf(t.stage) + 1], since: day, shown: 0 }); return t.stage; }
  return null;
}
// For the player's own screen: they wrote it, so they may see it.
export function tiesView(state) {
  const people = [...Object.values(state.npcs).filter(n => canTie(state, n.id)).map(n => ({ id: n.id, name: n.name })), ...(state.personalContacts || []).filter(c => !state.npcs[c.id] && canTie(state, c.id)).map(c => ({ id: c.id, name: { en: c.name, es: c.name } }))];
  return { allowed: allowed(state), max: TIES_MAX, people, list: (state.secretTies || []).map(t => ({ id: t.id, a: t.a, b: t.b, names: [t.a, t.b].map(id => ({ en: nameOf(state, id, 'en'), es: nameOf(state, id, 'es') })), stage: t.stage, auto: t.auto, since: t.since, paused: !allowed(state) || !canTie(state, t.a) || !canTie(state, t.b) })) };
}
