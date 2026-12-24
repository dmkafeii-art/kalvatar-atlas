// Presents and promises. Invented people only; no provider call.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
let seen = null, reply = {};
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = async (state, action) => { const r = await E.playTurn({ state: structuredClone(state), action: typeof action === 'string' ? { type: 'free', text: action } : action, narrator, dice: diceRoller([10, 10]) }); validateState(r.state, E.world); return r; };
const says = (line, stage) => ({ speaker: NELL, narration: line, speech: [{ index: 0, npc: NELL }], proposals: stage ? [{ type: 'bond', npc: NELL, stage }] : [] });

for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = base.npcs[NELL];
  base.location = { placeId: n.placeId, siteId: n.siteId }; n.met = true; n.status = 'companion'; base.party.companions = [NELL]; base.history.focus = NELL;
  base.preferences = normalizeNarrative({ rating: 'mature', romance: 'light', adultPlayer: true, adultCharacter: true });
  const ask = t(lang, '"Nell, will you marry me?"', '"Nell, ¿te casarías conmigo?"'), yes = t(lang, '"Yes. Yes, you fool," says Nell.', '«Sí. Claro que sí, tonto», dice Nell.');
  reply = says(yes, 'engaged');
  ok(!(await play(base, ask)).state.npcs[NELL].bond, lang + ' not before being together');
  const couple = structuredClone(base); couple.npcs[NELL].bond = { stage: 'together', since: 1, moments: 0 };
  reply = says(yes, 'married'); ok((await play(couple, ask)).state.npcs[NELL].bond.stage === 'together', lang + ' nobody marries by a sentence');
  reply = says(yes, 'engaged'); ok((await play(couple, t(lang, '"Pass the salt."', '"Pásame la sal."'))).state.npcs[NELL].bond.stage === 'together', lang + ' nor promises by accident');
  reply = says(t(lang, '"Ask me after the storm season," says Nell.', '«Pregúntame después de las tormentas», dice Nell.')); ok((await play(couple, ask)).state.npcs[NELL].bond.stage === 'together', lang + ' and they may want time');
  reply = says(yes, 'engaged'); let r = await play(couple, ask);
  const engaged = r.state; ok(engaged.npcs[NELL].bond.stage === 'engaged' && /engaged/.test(seen.romanceRule), lang + ' asked and answered');
  ok(!r.response.choices.some(c => c.id.startsWith('dismiss:') || c.id.startsWith('bond:wed')) && E.playerView(engaged).actions.some(a => a.id === 'bond:wed:' + NELL), lang + ' the day is the player’s to choose');
  reply = {};
  for (const how of [{ type: 'choice', choiceId: 'bond:wed:' + NELL }, t(lang, '*we get married today*', '*nos casamos hoy*')]) {
    r = await play(engaged, how);
    ok(r.state.npcs[NELL].bond.stage === 'married' && /merrin/.test(seen.romanceRule) && /leave them room/.test(seen.romanceRule), lang + ' the wedding, with the harbor’s custom');
    ok(r.state.time.elapsedMinutes - engaged.time.elapsedMinutes === 180 && r.state.law.names.goldwind.score === 1 && r.state.npcs[NELL].memory.some(m => /Married/.test(m.text)), lang + ' and everybody remembers');
  }
  ok(!(await play(couple, t(lang, '*we get married today*', '*nos casamos hoy*'))).state.law, lang + ' no wedding without a promise');
  const wed = r.state; reply = says(t(lang, '"It is over," says Nell.', '«Se acabó», dice Nell.'), 'ended');
  ok((await play(wed, t(lang, '"This is the end for us."', '"Esto se acabó."'))).state.npcs[NELL].bond.stage === 'ended', lang + ' and it can end');
  reply = {};
  const give = E.affordances(couple).find(a => a.kind === 'give' && a.npc === NELL);
  if (give) { r = await play(couple, { type: 'choice', choiceId: give.id }); ok(r.state.npcs[NELL].relationship.affection === couple.npcs[NELL].relationship.affection + 1, lang + ' a present warms');
    const again = E.affordances(r.state).find(a => a.kind === 'give' && a.npc === NELL); if (again) ok((await play(r.state, { type: 'choice', choiceId: again.id })).state.npcs[NELL].relationship.affection === r.state.npcs[NELL].relationship.affection, lang + ' once a day'); }
}
console.log(counter.count + ' vows assertions passed');
