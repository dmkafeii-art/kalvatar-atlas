// The inner life of somebody who could love the player: how they want, what draws them, what kind of day they have,
// and when they take the first step without being asked. Decided from who they are and what has been lived, with no
// dice and no model call. The DM is told; it plays the person. A first step is an offer: the player's answer is
// never written for them, and a "not now" is respected for a good while.
import { normalizeNarrative } from '../../character.mjs';
import { romancePossible, bondOf, isCouple } from './romance.mjs';
import { npcIdentity } from './living-world.mjs';
import { STYLES, LANGUAGES, languageOf, nextAct } from './affection.mjs';
import { moodOf, needsRoom, moodLine, tiesOf, sceneLine, actsOf, noteAct } from './feelings.mjs';

const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();
const seed = v => [...String(v)].reduce((n, c) => (n * 33 + c.codePointAt(0)) >>> 0, 5381);

// manner: how desire looks on this person. What they do about it, alone and in company, is in affection.mjs.
const NATURES = {
  bold: { from: /\b(?:candid|frank|outspoken|franc[oa]|bold|brazen|daring|forward|confident|fearless|atrevid[oa]|audaz|directa?|segur[oa] de si|descarad[oa]|lanzad[oa])\b/u, manner: 'direct: says what they want and holds the look', answers: 'plainly, looking at the player, the uncomfortable part included', takesNo: 'says “all right” and means it, and stays exactly as close as they were invited to be' },
  teasing: { from: /\b(?:teas\w+|flirt\w*|mischiev\w+|sly|witty|coquet[oa]|picar[oa]|provocador\w*|ironic[oa]|sarcastic[oa]?|traviesa|travieso)\b/u, manner: 'teasing: provokes, draws back, waits to be followed', answers: 'with a joke first, and the true answer right behind it', takesNo: 'drops the game at once; the next thing they say is without irony' },
  shy: { from: /\b(?:shy|timid|bashful|awkward|nervous|timid[oa]|vergonzos[oa]|torpe|nervios[oa])\b/u, manner: 'shy: hands and ears give them away; begins, stops, then dares all at once', answers: 'in pieces, correcting themselves, and more honest than they planned', takesNo: 'is relieved to be trusted with it, and says so badly' },
  tender: { from: /\b(?:tender|gentle|caring|sweet|kind|warm|tiern[oa]|dulce|carinos[oa]|amable|calid[oa]|protector\w*)\b/u, manner: 'tender: looks after the player first, and the care gives the desire away', answers: 'slowly, and asks one thing back to be sure they understood', takesNo: 'covers the player’s shoulders and asks what would feel good instead' },
  reserved: { from: /\b(?:reserved|quiet|stoic|silent|serious|disciplined|reservad[oa]|callad[oa]|seri[oa]|estoic[oa]|frio|fria|disciplinad[oa])\b/u, manner: 'reserved: few words, deeds instead; a look that lasts too long', answers: 'in one exact sentence, after a silence that is not empty', takesNo: 'nods, moves half a step to leave room, and stays' },
  proud: { from: /\b(?:proud|haughty|arrogant|stubborn|noble|vain|orgullos[oa]|altiv[oa]|arrogante|terc[oa]|testarud[oa]|vanidos[oa])\b/u, manner: 'proud: hates how much they want this; makes the player come closer, then cracks', answers: 'as if it cost nothing, and one word gives away that it did', takesNo: 'lifts their chin, then lets it go: being told the truth pleases them more than winning' },
  intense: { from: /\b(?:intense|passionate|fierce|obsess\w+|wild|intens[oa]|apasionad[oa]|fier[oa]|feroz|salvaje)\b/u, manner: 'intense: gives the player their whole attention, no small talk', answers: 'without looking away, as if nothing else had been said all day', takesNo: 'breathes out, lets go, and gives the talk the same whole attention' },
  playful: { from: /\b(?:playful|cheerful|funny|joyful|merry|jugueton\w*|alegre|divertid[oa]|bromista|risuen[oa])\b/u, manner: 'playful: bets, dares, laughter in the middle of wanting', answers: 'with an absurd exaggeration, and then the real thing in a lower voice', takesNo: 'declares the game a draw and proposes something silly to do together' },
};
const DRAWS = ['the player’s voice when it drops', 'their hands at work', 'how they stand up for others', 'how they listen', 'their laugh when nobody expects it', 'the calm they keep in danger', 'the marks the road has left on them', 'how they say no', 'the way they look at the sea', 'that they came back'];
const WANTS = ['to be asked, instead of guessed', 'to be held without talking', 'to lead for once', 'to hear the player say it first', 'a little longer outside, just the two of them', 'to forget the day they had', 'to dance, badly if need be', 'to be seen without their trade on them', 'to sleep beside the player and only that', 'to know where this is going'];
const DAYS = ['a good day; it shows', 'tired, and softer for it', 'something on their mind they will not say at first', 'restless, needs to move', 'in high spirits', 'thin-skinned today; a careless word lands', 'at peace, in no hurry'];

const HEAT = ['a hungry look they do not hide', 'a remark that means two things, and they wait to see which one the player hears', 'they enjoy being wanted, and ask for proof', 'they say what they would like, in words that stop just before saying it', 'they provoke, and are delighted when it works'];
// Wanting looks different on people who do not provoke.
const QUIET_HEAT = { shy: 'wants, blushes at wanting, and does not move away', tender: 'the care gives way, for a moment, to plain wanting', reserved: 'one look, unguarded, and then the other way' };
const LEADS = ['they turn the tables: it is the player who is made to wait', 'they say, low, what they have been wanting all day, leaving the last word out', 'they change the place: the window, the floor by the fire, the doorway', 'they stop to say something true, and only then go on', 'they ask for one precise thing', 'they decide that it is time to rest, talk or eat, and start doing it', 'they tell what they will do tomorrow, with the player in it'];
const contactOf = (state, id) => (state.personalContacts || []).find(c => c.id === id);
const toldOf = (state, n) => { const c = contactOf(state, n.id); return fold([c?.notes, c?.role, state.npcNotes?.[n.id], npcIdentity(n, 'en')?.portrayal, n.role?.en, n.role?.es].filter(v => typeof v === 'string').join(' . ')); };
export const affectionOf = (state, n) => languageOf(toldOf(state, n), seed(n.id));
export function natureOf(state, n) {
  const told = toldOf(state, n), keys = Object.keys(NATURES);
  // What the player wrote about somebody decides first, then the portrayal they already have; whoever has no description is still always the same person.
  const hits = keys.map(k => [k, told.search(NATURES[k].from)]).filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1]);
  return hits.length ? hits[0][0] : keys[seed(n.id) % keys.length];
}

// 0 nothing to show, 1 a warmth, 2 it shows, 3 for days now, 4 done waiting.
export function longing(state, n, day) {
  if (!romancePossible(state, n)) return 0;
  const p = normalizeNarrative(state.preferences), b = bondOf(state, n), love = n.relationship?.affection || 0;
  if (b?.stage === 'ended') return 0;
  if (!isCouple(b) && !p.topics.npcRomance) return 0;
  const base = isCouple(b) ? 2 : b?.stage === 'interest' ? 1 + Number(love >= 3) : love >= 4 ? 2 : love >= 2 ? 1 : 0;
  if (!base) return 0;
  const since = b?.lastDay == null ? null : day - b.lastDay;
  return Math.max(1, Math.min(4, base + Number(love >= 6) + Number(since != null && since >= 3) - Number(since === 0)));
}
const LONGING = ['', 'a warmth they keep mostly to themselves', 'they want the player, and it shows', 'they have been thinking of this for days', 'they are done waiting'];

const REFUSED = /(?<!\p{L})(?:ahora no|hoy no|esta noche no|no esta noche|otro dia|prefiero (?:dormir|estar sol[oa])|dejame (?:sol[oa]|en paz)|necesito espacio|solo amig[oa]s|not now|not tonight|another (?:time|night)|i(?:'d| would) rather (?:sleep|be alone)|leave me alone|i need space|just friends)(?!\p{L})/u;
export const saysNotNow = text => REFUSED.test(fold(text));

// Whether this person takes a first step in this reply. Spaced out, never over business, danger or a recent refusal.
export function firstStep(state, n, { day, alone = false, going = false, busy = false, text = '' }) {
  const turn = state.history.turns, last = state.history.desire, want = longing(state, n, day);
  if (going || busy || !want) return null;
  if (last && (last.quiet > turn || last.npc === n.id && turn - last.turn < (alone ? 2 : 3) || last.npc !== n.id && turn - last.turn < 3)) return null;
  if (saysNotNow(text)) return null;
  const h = state.health, kind = natureOf(state, n), at = seed(n.id) + turn;
  if (h && h.current * 2 < h.max) return { text: 'is worried: sees that the player is hurt, stops everything to tend to it, and the fear shows more than they meant' };
  const mood = moodOf(n, day), style = STYLES[kind];
  // Nobody flirts over something that hurts. After a night's sleep they may be the one to speak of it; or they want room.
  if (mood) return !needsRoom(n, day) || mood.kind === 'space' || mood.day === day || busy ? null : { text: style.mend };
  const p = normalizeNarrative(state.preferences), couple = isCouple(bondOf(state, n));
  // Two who are not a couple yet: company and words, no kiss out of nowhere.
  const act = nextAct(style, affectionOf(state, n), { alone: couple && alone && p.romance === 'private', did: actsOf(n), seed: at, chaste: p.romance !== 'private' || !couple });
  return act && { text: act.text, key: act.key };
}
// quiet: they were told no, and do not ask. calm: the private moment is over, but they are still themselves.
export function noteStep(state, n, turn, { quiet = 0, calm = 0, key = null } = {}) {
  noteAct(state.npcs[n.id], key);
  const old = state.history.desire || {}, until = (k, v) => Math.max(v ? turn + v : 0, old[k] > turn ? old[k] : 0), q = until('quiet', quiet), c = until('calm', calm);
  state.history.desire = { npc: n.id, turn, ...(q ? { quiet: q } : {}), ...(c ? { calm: c } : {}) };
}
// While it is quiet, a private moment only starts again if the player reaches for it.
export const quietNow = state => Math.max(state.history.desire?.quiet || 0, state.history.desire?.calm || 0) > state.history.turns;

// The person, in a few lines for the DM.
export function heartOf(state, n, { day, going = false, alone = false } = {}) {
  const want = longing(state, n, day);
  if (!want) return null;
  const kind = natureOf(state, n), x = NATURES[kind], style = STYLES[kind], at = seed(n.id), turn = state.history.turns, b = bondOf(state, n);
  const now = at + turn, mood = moodLine(state, n, day, kind), sore = Boolean(moodOf(n, day)), stands = tiesOf(state, n, { stage: b?.stage, want });
  // One side of them at a time: told whole in every reply, it would come back whole in every reply.
  const details = ['Drawn by ' + DRAWS[(at + Math.floor(now / 3)) % DRAWS.length] + '.', 'Today: ' + DAYS[(at + day * 3) % DAYS.length] + '.', 'They would like ' + WANTS[(at + day + Math.floor(now / 6)) % WANTS.length] + ' (never announced).',
    alone ? 'Alone together: ' + style.bare + '.' : 'In company: ' + style.open + '.', 'Affection, to them: ' + LANGUAGES[affectionOf(state, n)].line + '. Humor: ' + style.humor + '.', stands ? 'Where they stand: this person ' + stands + '.' : 'Humor: ' + style.humor + '.'];
  const hot = !sore && normalizeNarrative(state.preferences).romance === 'private' && (going || want >= 2);
  return { nature: x.manner, answers: x.answers, takesNo: x.takesNo, tender: style.tender, mood, sore, scene: sceneLine(state, n, turn), detail: details[now % details.length], longing: going ? 'they want the player and have stopped hiding it' : LONGING[want],
    // In a private scene the two take turns: every other reply is theirs, each time another way.
    lead: going && !sore && now % 3 !== 0 ? [style.lead, ...LEADS.slice(['shy', 'tender', 'reserved'].includes(kind) ? 2 : 0)][now % (LEADS.length + (['shy', 'tender', 'reserved'].includes(kind) ? -1 : 1))] : null,
    // Desire without shame, in their own manner. Words and looks; the register of the scene stays the same.
    heat: hot ? QUIET_HEAT[kind] && now % 2 ? QUIET_HEAT[kind] : QUIET_HEAT[kind] ? null : HEAT[now % HEAT.length] : null };
}

// Anybody with a life of their own, romance or not: every few turns of plain talk, somebody present does something
// that was not asked of them. It never moves money, things or people: those belong to the engine.
const OWN = ['brings up what is on their own mind and wants the player’s opinion', 'disagrees with something the player said or did, and says why', 'asks the player for a small favour that costs nothing', 'proposes where to go or what to do next, and has a reason', 'notices something nobody mentioned, here and now, and points at it', 'tells something that happened to them, short, because it matters today', 'teases the player about something real that happened', 'gets impatient, curious or bored, and acts on it', 'speaks to somebody else present, and the player hears it', 'asks the question they have been holding back'];
export const ownMove = (state, n) => (seed(n.id) + state.history.turns) % 3 ? null : OWN[Math.floor((seed(n.id) + state.history.turns) / 3) % OWN.length];

// Somebody who loves the player does not vanish when the scene moves on: now and then, word arrives from them.
export function awayWord(state, presentIds, day) {
  const turn = state.history.turns, sent = state.history.desire;
  if (sent && (sent.quiet > turn || turn - sent.turn < 6)) return null;
  return Object.values(state.npcs).filter(n => !presentIds.includes(n.id) && (n.status !== 'companion' || n.offDuty) && isCouple(bondOf(state, n)) && longing(state, n, day) >= 2).map(n => {
    const seen = Math.max(state.socialContinuity?.bonds?.[n.id]?.lastDay || 0, bondOf(state, n).lastDay || 0, n.wroteDay || 0);
    return { n, days: seen ? day - seen : 0 };
  }).filter(x => x.days >= 2).sort((a, b) => b.days - a.days || a.n.id.localeCompare(b.n.id))[0] || null;
}
export function validateHeart(state, fail) {
  const d = state.history?.desire, int = v => Number.isInteger(v) && v >= 0 && v <= 1e7;
  if (d != null && (typeof d !== 'object' || !Object.hasOwn(state.npcs, d.npc) || !int(d.turn) || d.quiet != null && !int(d.quiet) || d.calm != null && !int(d.calm))) fail('desire');
  for (const n of Object.values(state.npcs || {})) if (n.wroteDay != null && (!n.saveLocal || !int(n.wroteDay))) fail('npc letter');
}
