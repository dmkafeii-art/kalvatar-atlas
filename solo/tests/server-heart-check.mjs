// People who want something themselves: a steady nature, longing that follows what was lived, first steps nobody asked
// for, refusals respected, and word from a partner who is away. Never from friends, anyone young or family. Invented people.
import { engine, CHARACTER, makeCounter, atHome } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';
import { natureOf, longing, saysNotNow } from '../server/lib/heart.mjs';
import { bluntWords } from '../server/lib/romance.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
let seen = null, reply = {}, longest = 0;
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; const p = buildPrompt('narrate', ctx); longest = Math.max(longest, (ctx.romanceRule || '').length); ok(p.turn.length <= BUDGET.narrate.turn, 'fits the prompt'); return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = (state, a) => { seen = null; return E.playTurn({ state: structuredClone(state), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10, 10, 10]) }); };
const PRIVATE = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true, topics: { npcRomance: true } });
const STEP = /unasked, (.+?)\. It is their own act/;
const fresh = lang => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.location = { placeId: n.placeId, siteId: n.siteId }; n.met = true; s.history.focus = NELL; s.preferences = PRIVATE; n.bond = { stage: 'together', since: 1, moments: 0 }; return s; };

for (const lang of ['es', 'en']) {
  const base = fresh(lang), plain = t(lang, 'What news is there from the harbor?', '¿Qué noticias hay del puerto?');
  // Ordinary turns: they begin by themselves, spaced out, and not always the same way.
  let s = base; const steps = [];
  for (let i = 0; i < 20; i++) { s = (await play(s, plain)).state; const m = seen?.romanceRule?.match(STEP); if (m) steps.push([i, m[1]]); }
  ok(steps.length >= 4 && steps.length <= 7 && steps.every(([i], k) => !k || i - steps[k - 1][0] >= 3), lang + ' several first steps in twenty turns, with air between them: ' + steps.map(x => x[0]));
  ok(new Set(steps.map(x => x[1])).size >= 2, lang + ' and not always the same one');
  const first = await (async () => { let x = base; for (let i = 0; i < 8; i++) { x = (await play(x, plain)).state; if (STEP.test(seen.romanceRule || '')) return { rule: seen.romanceRule, state: x }; } })();
  ok(/Who they are here: /.test(first.rule) && /Today: |Drawn by |They would like |In company: |Alone together: |Affection, to them: |Where they stand: |Humor: /.test(first.rule) && /never write the player’s answer/.test(first.rule) && /never explicit/.test(first.rule) && !bluntWords(first.rule), lang + ' a person, with a limit');
  ok(validateState(JSON.parse(JSON.stringify(first.state)), E.world).history.desire.npc === NELL, lang + ' survives a reload');

  // "Not now" is an answer.
  let no = (await play(base, t(lang, '"Not tonight, Nell. I am exhausted."', '"Esta noche no, Nell. Estoy muerto de cansancio."'))).state, after = 0;
  ok(!STEP.test(seen.romanceRule || ''), lang + ' nobody insists in the same breath');
  for (let i = 0; i < 9; i++) { no = (await play(no, plain)).state; if (STEP.test(seen?.romanceRule || '')) after++; } ok(after === 0, lang + ' nor for a good while');

  // In a private scene they take every other reply.
  reply = { speaker: NELL, narration: t(lang, '"Come here," Nell says.', '«Ven aquí», dice Nell.'), speech: [{ index: 0, npc: NELL }], interlude: 'privacy' };
  s = atHome(structuredClone(base), NELL); const led = []; for (let i = 0; i < 6; i++) { s = (await play(s, t(lang, '*I kiss her slowly*', '*la beso despacio*'))).state; led.push(/This reply is theirs/.test(seen.romanceRule)); }
  ok(led.slice(1).filter(Boolean).length >= 2 && led.slice(1).some(x => !x), lang + ' they lead too: ' + led); reply = {};

  { const st = JSON.parse(buildPrompt('narrate', seen).turn).state; ok(seen.recent.length >= 3 && st.recent.length >= 3 && /stopped hiding/.test(seen.romanceRule), lang + ' the DM keeps the last three turns of the scene, and the desire does not cool half way'); }

  // Hurt comes before desire.
  const hurt = structuredClone(base); hurt.health.current = 1; await play(hurt, plain); ok(/is worried/.test(seen.romanceRule || ''), lang + ' they see that the player is hurt');

  // Interest that is not a couple: only when the player allows it, and small.
  const drawn = structuredClone(base); delete drawn.npcs[NELL].bond; drawn.npcs[NELL].relationship.affection = 4; await play(drawn, plain); ok(STEP.test(seen.romanceRule || ''), lang + ' somebody drawn to the player shows it');
  const quiet = structuredClone(drawn); quiet.preferences = normalizeNarrative({ ...PRIVATE, topics: { ...PRIVATE.topics, npcRomance: false } }); await play(quiet, plain); ok(!seen.romanceRule, lang + ' not if the player turned it off');
  for (const [why, change] of [['friend', x => { x.npcs[NELL].relationship.affection = 1; }], ['young', x => { x.npcs[NELL].role = { en: 'girl, 16 years old', es: 'muchacha, 16 años' }; }], ['over', x => { x.npcs[NELL].bond = { stage: 'ended', since: 1, moments: 0 }; }], ['off', x => { x.preferences = normalizeNarrative({ ...PRIVATE, romance: 'off' }); }]]) {
    const x = structuredClone(drawn); change(x); for (let i = 0; i < 3; i++) { x.history.turns = i * 7; await play(x, plain); ok(!STEP.test(seen?.romanceRule || '') && !/Longing/.test(seen?.romanceRule || ''), lang + ' no desire from: ' + why); }
  }

  // Away from each other, word arrives once, reported, and nobody is conjured into the room.
  const apart = structuredClone(base), other = E.world.place('goldwind').sites.find(x => x.id !== apart.npcs[NELL].siteId); apart.location.siteId = other.id; apart.history.focus = null; apart.history.lastExchange = null; apart.npcs[NELL].bond.lastDay = 1; apart.time.elapsedMinutes = 6 * 1440;
  const look = E.affordances(apart).find(a => a.available && a.id === 'wait');
  const word = await play(apart, { type: 'choice', choiceId: look.id });
  if (!seen?.romanceRule) console.log(look.id, seen?.resolution?.affordance, seen?.conversation, Object.values(word.state.npcs).filter(n => n.met).map(n => n.id));
  ok(/Word arrives from Nell/.test(seen?.romanceRule || '') && word.state.npcs[NELL].wroteDay && word.state.npcs[NELL].siteId === apart.npcs[NELL].siteId, lang + ' word from somebody who misses the player');
  await play(word.state, { type: 'choice', choiceId: look.id }).catch(() => {}); ok(!/Word arrives/.test(seen?.romanceRule || ''), lang + ' once');
}
// Who they are: told by the player's own notes, steady otherwise.
{ const s = fresh('es'), n = s.npcs[NELL], was = natureOf(s, n); s.history.turns = 50; ok(natureOf(s, n) === was, 'the same person every day');
  for (const [notes, kind] of [['Es tímida, pero valiente cuando importa.', 'shy'], ['Orgullosa y terca como ella sola.', 'proud'], ['Sarcástica, siempre con una broma lista.', 'teasing'], ['Quiet and disciplined.', 'reserved']]) { s.personalContacts = [{ id: NELL, notes, role: '', kind: 'friend' }]; ok(natureOf(s, n) === kind, 'told by the notes: ' + kind); }
  s.personalContacts = []; ok(natureOf(s, n) === 'bold', 'and by the portrayal they already have'); const day0 = longing(s, n, 2); n.bond.lastDay = 2; const close = longing(s, n, 2), far = longing(s, n, 9); ok(close < far && far >= day0, 'longing eases after closeness and grows with days apart'); }
ok(saysNotNow('Hoy no, amor') && saysNotNow('Not now.') && !saysNotNow('¿Por qué no nos vamos?') && !saysNotNow('no me sueltes'), 'a no is a no, and a yes with a "no" in it is not');
{ const s = fresh('en'); s.history.desire = { npc: 'nobody', turn: 1 }; let refused = false; try { validateState(JSON.parse(JSON.stringify(s)), E.world); } catch { refused = true; } ok(refused, 'forged longing is refused'); }
console.log(counter.count + ' heart assertions passed; longest rule ' + longest);
