// The Adventurers tables reach the narrator as background, at the right moments and never over a scene.
import { engine, world, lore, CHARACTER, makeCounter } from './server-helpers.mjs';
import { buildRuntime } from '../data/build.mjs';
import { createWorld } from '../server/lib/world.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { rollReason, rollTable, ROLL } from '../server/lib/table-rolls.mjs';
const E = engine(), W = world(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', pick = (l, en, es) => l === 'es' ? es : en;
let seen = null, prompt = null;
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; prompt = buildPrompt('narrate', c); ok(prompt.turn.length <= BUDGET.narrate.turn, 'within the budget'); return { proposal: { narration: 'x.', speaker: null, choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = async (s, a) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) }); validateState(r.state, E.world); return r; };
// Same rows from the light index the Worker carries.
const light = createWorld(buildRuntime(lore()).index, { passages: async () => ({ sections: [] }) });
for (const region of ['heartland', 'northern-frontier', 'southern-wilds', 'icy-expanse']) for (const set of ['hooks', 'notices', 'travel']) ok(W.tableRows(region, set).length > 0 && JSON.stringify(W.tableRows(region, set)) === JSON.stringify(light.tableRows(region, set)), region + ' ' + set + ' in both');
ok(!W.tableRows('nowhere', 'hooks').length, 'an unknown region has none');
for (const lang of ['en', 'es']) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  n.met = true; s.location = { placeId: n.placeId, siteId: n.siteId }; s.history.focus = NELL; s.purse.bits = 100;
  const walk = await play(s, pick(lang, '*we stroll along the quay*', '*paseamos por el muelle*'));
  ok(seen.tableRoll?.text && walk.record.tableRoll.reason === 'wander' && prompt.turn.includes('table_roll'), lang + ' a stroll shows something of the town');
  ok(W.tableRows('heartland', 'hooks').concat(W.tableRows('heartland', 'notices'), W.tableRows('heartland', 'travel')).some(r => r.text[lang] === seen.tableRoll.text), lang + ' in the language of the story, from its region');
  ok(walk.state.purse.bits === 100 && !walk.state.quests?.length, lang + ' it starts nothing');
  await play(walk.state, pick(lang, '*we stroll on*', '*seguimos paseando*')); ok(!seen.tableRoll, lang + ' not again at once');
  await play(s, pick(lang, '"Any news around here?"', '"¿Qué hay de nuevo por aquí?"')); ok(seen.tableRoll, lang + ' asking for news brings some');
  for (const line of pick(lang, ['"You look lovely tonight."', '"Later we will walk along the quay."', '(we stroll along the quay?)', '"How much for some flowers?"'], ['"Te ves hermosa esta noche."', '"Luego paseamos por el muelle."', '(¿paseamos por el muelle?)', '"¿Cuánto por unas flores?"'])) { await play(s, line); ok(!seen.tableRoll, lang + ' nothing over: ' + line); }
  const inn = await play(s, { type: 'choice', choiceId: E.affordances(s).find(a => a.available && a.shopVerb === 'enter' && a.venueKind === 'inn').id }); ok(!inn.state.history.tableRolls, lang + ' the innkeeper’s own greeting uses none');
  const room = await play({ ...inn.state, history: { ...inn.state.history, tableRolls: undefined } }, { type: 'choice', choiceId: 'lodging:rent' }); ok(!seen.tableRoll && room.state.lodging.inside, lang + ' never in a private room');
  await play({ ...room.state, history: { ...room.state.history, tableRolls: undefined } }, pick(lang, '*I walk around the room*', '*camino por el cuarto*')); ok(!seen.tableRoll, lang + ' nor while pacing in it');
}
// Same turn, same row; rows do not repeat until the rest have come up.
const st = { character: { name: 'A' }, location: { placeId: 'goldwind', siteId: null }, history: {} }, a = rollTable(W, structuredClone(st), { reason: 'wander', turn: 9 }), b = rollTable(W, structuredClone(st), { reason: 'wander', turn: 9 }); ok(a.row.id === b.row.id, 'a retry tells the same');
const ids = []; for (let t = 1; t <= 30; t++) { const x = rollTable(W, st, { reason: 'wander', turn: t * ROLL.every + 1 }); st.history.tableRolls = x.mark; ids.push(x.row.id); } ok(new Set(ids).size === 30, 'thirty rolls, thirty rows');
ok(rollReason({ moved: true }) === 'arrive' && rollReason({ selected: { kind: 'travel' } }) === 'travel' && rollReason({ text: '"we walk"' }) === null, 'reasons');
console.log(counter.count + ' table roll assertions passed');
