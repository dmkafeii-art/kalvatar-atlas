// The inner life of somebody who could love the player: how they want, what draws them, what kind of day they have,
// and when they take the first step without being asked. Decided from who they are and what has been lived, with no
// dice and no model call. The DM is told; it plays the person. A first step is an offer: the player's answer is
// never written for them, and a "not now" is respected for a good while.
import { normalizeNarrative } from '../../character.mjs';
import { romancePossible, bondOf, isCouple } from './romance.mjs';
import { npcIdentity } from './living-world.mjs';

const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase();
const seed = v => [...String(v)].reduce((n, c) => (n * 33 + c.codePointAt(0)) >>> 0, 5381);

// manner: how desire looks on this person. begin: how they start. lead: how they take the scene onward.
const NATURES = {
  bold: { from: /\b(?:candid|frank|outspoken|franc[oa]|bold|brazen|daring|forward|confident|fearless|atrevid[oa]|audaz|directa?|segur[oa] de si|descarad[oa]|lanzad[oa])\b/u, manner: 'direct: says what they want and holds the look', begin: 'steps close and says plainly what they have been thinking', lead: 'they set the pace and say aloud what they want next' },
  teasing: { from: /\b(?:teas\w+|flirt\w*|mischiev\w+|sly|witty|coquet[oa]|picar[oa]|provocador\w*|ironic[oa]|sarcastic[oa]?|traviesa|travieso)\b/u, manner: 'teasing: provokes, draws back, waits to be followed', begin: 'says something with two meanings and lets the silence do the rest', lead: 'they stop a breath short of what the player expects, smiling, and make them ask' },
  shy: { from: /\b(?:shy|timid|bashful|awkward|nervous|timid[oa]|vergonzos[oa]|torpe|nervios[oa])\b/u, manner: 'shy: hands and ears give them away; begins, stops, then dares all at once', begin: 'starts a sentence twice, gives up on words and reaches for the player’s hand', lead: 'a sudden daring that surprises even them, and a laugh hidden in the player’s shoulder' },
  tender: { from: /\b(?:tender|gentle|caring|sweet|kind|warm|tiern[oa]|dulce|carinos[oa]|amable|calid[oa]|protector\w*)\b/u, manner: 'tender: looks after the player first, and the care gives the desire away', begin: 'mends a collar or brushes off dust, and the hand stays', lead: 'they slow everything down and learn the player by touch, asking with their eyes' },
  reserved: { from: /\b(?:reserved|quiet|stoic|silent|serious|disciplined|reservad[oa]|callad[oa]|seri[oa]|estoic[oa]|frio|fria|disciplinad[oa])\b/u, manner: 'reserved: few words, deeds instead; a look that lasts too long', begin: 'puts down what they were doing, shuts the noise out and stands very near, saying little', lead: 'control slips by one visible thread, and they let it' },
  proud: { from: /\b(?:proud|haughty|arrogant|stubborn|noble|vain|orgullos[oa]|altiv[oa]|arrogante|terc[oa]|testarud[oa]|vanidos[oa])\b/u, manner: 'proud: hates how much they want this; makes the player come closer, then cracks', begin: 'complains that the player has kept them waiting, and does not move away', lead: 'they demand, then ask, and the asking costs them something' },
  intense: { from: /\b(?:intense|passionate|fierce|obsess\w+|wild|intens[oa]|apasionad[oa]|fier[oa]|feroz|salvaje)\b/u, manner: 'intense: gives the player their whole attention, no small talk', begin: 'crosses the distance as if the rest of the day did not exist', lead: 'they pull the player in, forehead to forehead, and do not let the moment go loose' },
  playful: { from: /\b(?:playful|cheerful|funny|joyful|merry|jugueton\w*|alegre|divertid[oa]|bromista|risuen[oa])\b/u, manner: 'playful: bets, dares, laughter in the middle of wanting', begin: 'proposes a bet whose stake is a kiss, or steals something and runs three steps', lead: 'they turn it into a game with rules made up on the spot, and cheat' },
};
const DRAWS = ['the player’s voice when it drops', 'their hands at work', 'how they stand up for others', 'how they listen', 'their laugh when nobody expects it', 'the calm they keep in danger', 'the marks the road has left on them', 'how they say no', 'the way they look at the sea', 'that they came back'];
const WANTS = ['to be asked, instead of guessed', 'to be held without talking', 'to lead for once', 'to hear the player say it first', 'a little longer outside, just the two of them', 'to forget the day they had', 'to dance, badly if need be', 'to be seen without their trade on them', 'to sleep beside the player and only that', 'to know where this is going'];
const DAYS = ['a good day; it shows', 'tired, and softer for it', 'something on their mind they will not say at first', 'restless, needs to move', 'in high spirits', 'thin-skinned today; a careless word lands', 'at peace, in no hurry'];

const LEADS = ['they change the place: the window, the floor by the fire, the doorway', 'they stop to say something true, and only then go on', 'they ask for one precise thing', 'they decide that it is time to rest, talk or eat, and start doing it', 'they tell what they will do tomorrow, with the player in it'];
const contactOf = (state, id) => (state.personalContacts || []).find(c => c.id === id);
export function natureOf(state, n) {
  const c = contactOf(state, n.id), told = fold([c?.notes, c?.role, npcIdentity(n, 'en')?.portrayal, n.role?.en, n.role?.es].filter(v => typeof v === 'string').join(' . ')), keys = Object.keys(NATURES);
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
  const base = isCouple(b) ? 2 : b?.stage === 'interest' ? 1 + Number(love >= 3) : love >= 5 ? 2 : love >= 3 ? 1 : 0;
  if (!base) return 0;
  const since = b?.lastDay == null ? null : day - b.lastDay;
  return Math.max(1, Math.min(4, base + Number(love >= 6) + Number(since != null && since >= 3) - Number(since === 0)));
}
const LONGING = ['', 'a warmth they keep mostly to themselves', 'they want the player, and it shows', 'they have been thinking of this for days', 'they are done waiting'];

const REFUSED = /(?<!\p{L})(?:ahora no|hoy no|esta noche no|no esta noche|otro dia|prefiero (?:dormir|estar sol[oa])|dejame (?:sol[oa]|en paz)|necesito espacio|solo amig[oa]s|not now|not tonight|another (?:time|night)|i(?:'d| would) rather (?:sleep|be alone)|leave me alone|i need space|just friends)(?!\p{L})/u;
export const saysNotNow = text => REFUSED.test(fold(text));

const TOGETHER = {
  private: ['begins it: a kiss, or a hand at the player’s collar, and then waits for the answer', 'asks the player to stay, in words, without a joke to hide behind', 'says what they imagined during the day, as far as they dare', 'takes the player’s hand and puts it where their heart is beating too fast'],
  public: ['leans in to say something only the player can hear', 'asks the player to leave with them, now or in a little while', 'makes a concrete plan for tonight, for two', 'finds an excuse to touch the player in passing, and is caught doing it', 'claims the seat, the dance or the walk beside the player before anybody else can'],
};
const DRAWN = ['finds a reason to stay when they could have left', 'asks something a little too personal, and does not take it back', 'touches the player’s sleeve and forgets to let go', 'asks the player to walk with them, only as far as the corner', 'has remembered something small the player said, and shows it'];

// Whether this person takes a first step in this reply. Spaced out, never over business, danger or a recent refusal.
export function firstStep(state, n, { day, alone = false, going = false, busy = false, text = '' }) {
  const turn = state.history.turns, last = state.history.desire, want = longing(state, n, day);
  if (going || busy || !want) return null;
  if (last && (last.quiet > turn || last.npc === n.id && turn - last.turn < (alone ? 3 : 6) || last.npc !== n.id && turn - last.turn < 4)) return null;
  if (saysNotNow(text) || want < (isCouple(bondOf(state, n)) ? 2 : 1)) return null;
  const h = state.health, kind = natureOf(state, n), at = seed(n.id) + turn;
  if (h && h.current * 2 < h.max) return 'is worried: sees that the player is hurt, stops everything to tend to it, and the fear shows more than they meant';
  if (!isCouple(bondOf(state, n))) return DRAWN[at % DRAWN.length];
  const list = [NATURES[kind].begin, ...(normalizeNarrative(state.preferences).romance === 'private' && alone ? TOGETHER.private : TOGETHER.public)];
  return list[at % list.length];
}
export function noteStep(state, n, turn, quiet = 0) { const until = Math.max(quiet ? turn + quiet : 0, state.history.desire?.quiet > turn ? state.history.desire.quiet : 0); state.history.desire = { npc: n.id, turn, ...(until ? { quiet: until } : {}) }; }
// While it is quiet, a private moment only starts again if the player reaches for it.
export const quietNow = state => state.history.desire?.quiet > state.history.turns;

// The person, in a few lines for the DM.
export function heartOf(state, n, { day, going = false } = {}) {
  const want = longing(state, n, day);
  if (!want) return null;
  const x = NATURES[natureOf(state, n)], at = seed(n.id);
  // One side of them at a time: told whole in every reply, it would come back whole in every reply.
  const now = at + state.history.turns, details = ['Drawn by ' + DRAWS[(at + Math.floor(now / 3)) % DRAWS.length] + '.', 'Today: ' + DAYS[(at + day * 3) % DAYS.length] + '.', 'They would like ' + WANTS[(at + day + Math.floor(now / 6)) % WANTS.length] + ' (never announced).'];
  return { nature: x.manner, detail: details[now % 3], longing: going ? 'they want the player and have stopped hiding it' : LONGING[want],
    // In a private scene the two take turns: every other reply is theirs, each time another way.
    lead: going && now % 2 === 0 ? [x.lead, ...LEADS][Math.floor(now / 2) % (LEADS.length + 1)] : null };
}

// Somebody who loves the player does not vanish when the scene moves on: now and then, word arrives from them.
export function awayWord(state, presentIds, day) {
  const turn = state.history.turns, sent = state.history.desire;
  if (sent && (sent.quiet > turn || turn - sent.turn < 6)) return null;
  return Object.values(state.npcs).filter(n => !presentIds.includes(n.id) && n.status !== 'companion' && isCouple(bondOf(state, n)) && longing(state, n, day) >= 2).map(n => {
    const seen = Math.max(state.socialContinuity?.bonds?.[n.id]?.lastDay || 0, bondOf(state, n).lastDay || 0, n.wroteDay || 0);
    return { n, days: seen ? day - seen : 0 };
  }).filter(x => x.days >= 2).sort((a, b) => b.days - a.days || a.n.id.localeCompare(b.n.id))[0] || null;
}
export function validateHeart(state, fail) {
  const d = state.history?.desire, int = v => Number.isInteger(v) && v >= 0 && v <= 1e7;
  if (d != null && (typeof d !== 'object' || !Object.hasOwn(state.npcs, d.npc) || !int(d.turn) || d.quiet != null && !int(d.quiet))) fail('desire');
  for (const n of Object.values(state.npcs || {})) if (n.wroteDay != null && (!n.saveLocal || !int(n.wroteDay))) fail('npc letter');
}
