// What the numbers on the sheet mean in the story, and what is in the hand. Invented people; no provider call.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { bearing, effortless } from '../server/lib/bearing.mjs';
import { weaponKind } from '../server/lib/fight.mjs';
import { skillBonus } from '../character.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
const hero = scores => ({ ...CHARACTER, adventure: { class: 'fighter', level: 6, capabilities: 'Tested' }, advanced: { scores: { might: 10, finesse: 10, endurance: 10, intellect: 10, insight: 10, presence: 10, ...scores }, maxHp: 50, trained: ['athletics'], subclass: '' } });
let seen = null, wants = null;
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: wants }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x' }, usage: {} }; } };
const start = (lang, c) => { const s = E.createState({ characterInput: c, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL]; s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 5000; return s; };
const play = async (state, action, dice = [10, 10, 10]) => { const r = await E.playTurn({ state: structuredClone(state), action: typeof action === 'string' ? { type: 'free', text: action } : action, narrator, dice: diceRoller(dice) }); validateState(r.state, E.world); return r; };
// Low scores show as much as high ones, also at the ordinary -1 of a character without an advanced sheet.
for (const k of ['might', 'finesse', 'endurance', 'intellect', 'insight', 'presence']) for (const v of [8, 6, 14, 18, 20]) ok(bearing(hero({ [k]: v }))?.[k], k + ' ' + v + ' shows');
ok(!bearing(hero({ finesse: 12 })) && /clumsy/.test(bearing({ ...CHARACTER, attributes: { ...CHARACTER.attributes, finesse: -1 } }).finesse), 'an ordinary score says nothing, a low one does');
const pick = choiceId => ({ type: 'choice', choiceId });

for (const [n, k] of [['A dagger', 'quick'], ['Una daga', 'quick'], ['A cutlass', 'blade'], ['A boarding axe', 'heavy'], ['Una lanza o una pica de abordaje', 'reach'], ['A crossbow', 'bow'], ['An Aurelion fine-work pistol', 'gun'], ['A lantern', null]]) ok(weaponKind(n) === k, n + ' is ' + k);

for (const lang of ['en', 'es']) {
  const plain = start(lang, CHARACTER), giant = start(lang, hero({ might: 20 })), beauty = start(lang, hero({ presence: 18 })), cat = start(lang, hero({ finesse: 18 }));
  ok(!bearing(hero({})) && /superhuman/.test(bearing(giant.character).might) && /heads turn/.test(bearing(beauty.character).presence) && /graceful/.test(bearing(cat.character).finesse), lang + ' the numbers in words');
  await play(giant, t(lang, '"Good evening."', '"Buenas noches."'));
  const prompt = buildPrompt('narrate', seen); ok(/superhuman/.test(prompt.turn) && /not consent/.test(prompt.turn) && prompt.turn.length <= BUDGET.narrate.turn, lang + ' and the DM reads them');
  const mixed = start(lang, hero({ might: 20, finesse: 6, endurance: 18, intellect: 8, insight: 7, presence: 20 }));
  await play(mixed, t(lang, '*I cross the room with the tray*', '*cruzo el salón con la bandeja*'));
  const full = buildPrompt('narrate', seen); ok(/very clumsy/.test(full.turn) && /superhuman/.test(full.turn) && /never changes the result/.test(full.turn) && full.turn.length <= BUDGET.narrate.turn, lang + ' strong and clumsy at once, within budget');
  const sees = s => JSON.stringify([...E.contextFor(s, { type: 'free', text: 'x' }, E.affordances(s), []).strangers]);
  ok(/heartbeat|latido/.test(sees(beauty)) && /strength with their eyes|fuerza con la mirada/.test(sees(giant)) && !/heartbeat|latido/.test(sees(plain)), lang + ' strangers notice');

  // Easy for them: no dice. Never somebody else's mind.
  wants = { skill: 'athletics', dc: 13, mode: 'normal', stakes: 'time', reason: 'a stuck gate' };
  const gate = t(lang, '*I lift the fallen gate*', '*levanto el portón caído*');
  let r = await play(giant, gate); ok(!r.response.check && /easy/.test(seen.resolution.ease), lang + ' the gate simply lifts');
  r = await play(plain, gate); ok(r.response.check && !seen.resolution.ease, lang + ' somebody else has to roll');
  ok(!effortless(beauty.character, { skill: 'persuasion', dc: 10, mode: 'normal' }), lang + ' beauty commands nobody');
  wants = null;

  // The fight.
  const punch = t(lang, '*I punch the guard*', '*golpeo al guardia*');
  r = await play(giant, punch, [13]); ok(r.state.combat.left === 1 && r.response.check.skill === 'melee', lang + ' two blows in one, by strength: ' + r.state.combat.left);
  r = await play(start(lang, hero({ might: 12 })), punch, [15]); ok(r.state.combat.left === 2, lang + ' an ordinary fist lands once');
  const of = (s, id) => E.affordances(s).find(a => a.id === id), base = (await play(cat, punch, [20])).state, slow = (await play(start(lang, hero({})), punch, [20])).state;
  ok(of(base, 'fight:flee').check.dc < of(slow, 'fight:flee').check.dc && of(base, 'fight:guard').check.dc < of(slow, 'fight:guard').check.dc, lang + ' quick feet');
  const armed = (s, name) => { const x = structuredClone(s); x.inventory.push({ id: 'custom:item:1', localId: 'custom:item:1', name: { en: name[0], es: name[1] }, qty: 1, source: 'alpha-inventory', acquiredTurn: 1, details: { kind: 'other', description: '', origin: '', acquisition: '', documentation: '', assessment: '' } }); x.history.turns = 5; x.equipment = { hand: 'custom:item:1' }; return x; };
  const fight = async (who, name, dice) => play(armed(who, name), t(lang, '*I attack the guard*', '*ataco al guardia*'), dice);
  r = await fight(cat, ['A dagger', 'Una daga'], [15]); ok(r.response.check.skill === 'nimble' && r.state.combat.left === 1 && new RegExp(t(lang, 'your dagger', 'tu daga')).test(of(r.state, 'fight:attack').label[lang]), lang + ' a dagger in quick hands: ' + of(r.state, 'fight:attack').label[lang]);
  r = await fight(cat, ['A spear', 'Una lanza'], [3, 15]); ok(r.response.check.mode === 'advantage', lang + ' a spear strikes first');
  r = await fight(cat, ['A crossbow', 'Una ballesta'], [1]); ok(r.response.check.skill === 'aim' && r.state.health.current === cat.health.current, lang + ' a missed shot from afar does not hurt');
  r = await fight(cat, ['A pistol', 'Una pistola'], [10]); ok(r.state.combat.fired && r.state.combat.left === 1, lang + ' a pistol hits hard, once');
  ok(of(r.state, 'fight:attack').check.skill === 'melee', lang + ' then it is empty');
  r = await play(r.state, pick('fight:guard'), [20]); ok(!r.state.combat.fired && /reload|Recargas/.test(r.response.narration), lang + ' until there is time to reload');
}
ok(skillBonus(hero({ might: 20 }), 'melee').modifier === 8 && skillBonus(CHARACTER, 'melee').attributeModifier === CHARACTER.attributes.might, 'fighting uses the body');
console.log(counter.count + ' bearing assertions passed');
