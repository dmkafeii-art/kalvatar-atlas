// A fight, one exchange per turn. Invented people only; no provider call.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { notAnAct } from '../server/lib/engine.mjs';
import { normalizeNarrative } from '../character.mjs';
import { readAttack } from '../server/lib/fight.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
const reads = s => readAttack(s, notAnAct);
for (const s of ['*ataco al marinero*', '*le doy un puñetazo al matón*', '*apuñalo al guardia con la daga*', '*I punch the sailor*', '*I attack the wolf*', '*I stab the thug with my knife*', '*lo golpeo*', '*I hit him*', '*golpeo al borracho*', '*mato al guardia*']) ok(reads(s), 'a blow: ' + s);
for (const s of ['*la ataco a besos*', '*golpeo la mesa*', '*I hit the table*', '*le doy un golpe suave en el hombro*', '*le pego un beso*', '*I playfully punch her*', '"ataco al amanecer"', '¿ataco al guardia?', '*no ataco a nadie*', '*jugamos a las cartas*', '*I strike a match*', '*I hit the road*', '*ataco el plato de sopa*', '*la abrazo*', '*mato el tiempo con un libro*', '*I kill time by the fountain*', '*si me toca lo golpeo*', '*esquivo el charco*']) ok(!reads(s) || reads(s).bare, 'not a blow: ' + s);
ok(reads('*ataco al oso*').human === false && reads('*ataco al guardia*').strength === 'strong' && reads('*ataco al niño*').young, 'who it is');

let seen = null, reply = {}, wants = null;
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: wants }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = async (state, action, dice = [15, 15, 15, 15]) => { seen = null; const r = await E.playTurn({ state: structuredClone(state), action: typeof action === 'string' ? { type: 'free', text: action } : action, narrator, dice: diceRoller(dice) }); validateState(r.state, E.world); return r; };
const pick = choiceId => ({ type: 'choice', choiceId }), ids = r => r.response.choices.map(c => c.id).join();

for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.purse.bits = 1000;
  const punch = t(lang, '*I punch the sailor*', '*golpeo al marinero*');
  let r = await play(base, punch, [20, 20]);
  const on = r.state;
  ok(on.combat.left === 1 && on.combat.lethal === false && on.law.records[0].crime === 'brawl', lang + ' the first blow lands, and it is a brawl');
  ok(ids(r) === 'fight:attack,fight:guard,fight:daunt,fight:flee,fight:yield', lang + ' choices: ' + ids(r));
  ok(E.affordances(on).filter(a => ['move', 'travel', 'rest'].includes(a.kind)).every(a => !a.available && a.reason === 'fight') && E.playerView(on).fight.max === 2, lang + ' the rest waits');
  ok(seen.fightRule && !seen.lawRule && buildPrompt('narrate', seen).turn.length <= BUDGET.narrate.turn, lang + ' the DM tells only the exchange');
  r = await play(on, t(lang, '*I hit him again*', '*lo golpeo otra vez*'), [20]);
  ok(r.state.combat.left === 0 && ids(r) === 'fight:spare,fight:finish', lang + ' beaten: the player decides');
  const mercy = r.state;
  r = await play(mercy, t(lang, '*I let him go*', '*lo dejo ir*')); ok(!r.state.combat && !r.state.law.records.some(x => x.crime === 'murder'), lang + ' spared');
  r = await play(mercy, pick('fight:finish')); ok(!r.state.combat && r.state.law.records.some(x => x.crime === 'murder'), lang + ' killed in the open: murder');

  r = await play(on, pick('fight:attack'), [1]); ok(r.state.health.current < on.health.current && r.state.combat.left === 1 && r.state.health.conditions.includes('bruised'), lang + ' a miss costs');
  r = await play(on, pick('fight:guard'), [20]); ok(r.state.combat.edge && E.affordances(r.state).find(a => a.id === 'fight:attack').check.mode === 'advantage', lang + ' an opening');
  r = await play(on, t(lang, '"Give up!"', '"¡Ríndete!"'), [20]); ok(!r.state.combat, lang + ' they yield');
  r = await play(on, pick('fight:flee'), [20]); ok(!r.state.combat, lang + ' away');
  const weak = structuredClone(on); weak.health.current = 1;
  r = await play(weak, pick('fight:attack'), [1]); ok(!r.state.combat && r.state.health.current === 1 && r.state.status === 'active', lang + ' fists never kill');
  wants = { skill: 'investigation', dc: 10, mode: 'normal', stakes: 'harm', reason: 'throws a net' };
  reply = { proposals: [{ type: 'harm', amount: 2 }] };
  r = await play(on, t(lang, '*I tip the barrels over so they roll toward the sailor*', '*vuelco los barriles para que rueden hacia el marinero*'), [20]); ok(r.state.combat.left === 0, lang + ' an idea of the player’s own counts as a blow');
  r = await play(on, t(lang, '*I tip the barrels over so they roll toward the sailor*', '*vuelco los barriles para que rueden hacia el marinero*'), [1]); ok(on.health.current - r.state.health.current === 1 || on.health.current - r.state.health.current === 2, lang + ' and is not paid for twice');
  wants = null; reply = {};
  r = await play(on, t(lang, '"Who sent you?"', '"¿Quién te mandó?"')); ok(r.state.combat.left === on.combat.left && r.state.health.current === on.health.current, lang + ' words cost nothing');

  // Somebody else starts it.
  const threat = t(lang, '"I will not pay you. Is that a threat?"', '"No te voy a pagar. ¿Es una amenaza?"');
  reply = { proposals: [{ type: 'fight', name: t(lang, 'The man with the scar', 'El de la cicatriz'), npc: null, strength: 'deadly', human: true, armed: true }] };
  r = await play(base, threat); const ambush = r.state;
  ok(ambush.combat.started === 'foe' && ambush.combat.lethal && ambush.health.current === base.health.current && !ambush.law?.records?.length, lang + ' attacked, unhurt so far, and no crime of the player’s');
  ok(!(await play(base, t(lang, '"Lovely evening."', '"Qué linda noche."'))).state.combat, lang + ' never out of nowhere');
  ok(!(await play({ ...structuredClone(base), preferences: normalizeNarrative({ rating: 'pg13', violence: 'off' }) }, threat)).state.combat, lang + ' nor with violence off');
  reply = {};
  r = await play(ambush, pick('fight:yield')); ok(r.state.purse.bits === 900 && !r.state.combat, lang + ' giving in costs a tenth of the purse');
  const dying = structuredClone(ambush); dying.health.current = 1;
  r = await play(dying, pick('fight:attack'), [1]); ok(r.state.status === 'defeated' && !r.state.combat, lang + ' a blade can end it');
  r = await play(ambush, pick('fight:daunt'), [20]); ok(r.state.combat || r.state.law.names.goldwind.score === 1, lang + ' the town hears who stood up');

  // Known people: remembered, never a companion by reflex, and not the ones a quest needs.
  r = await play(base, t(lang, '*I punch Nell*', '*golpeo a Nell*'), [20]); ok(r.state.combat.npc === NELL && r.state.npcs[NELL].relationship.trust <= nell.relationship.trust - 3, lang + ' Nell will not forget');
  const nellDown = structuredClone(r.state); nellDown.combat.left = 0; ok(!E.affordances(nellDown).some(a => a.id === 'fight:finish'), lang + ' and the story still needs her');
  const friend = structuredClone(base); friend.npcs[NELL].status = 'companion'; friend.party.companions = [NELL];
  ok(!(await play(friend, t(lang, '*I punch Nell*', '*golpeo a Nell*'), [20])).state.combat, lang + ' a companion is a scene, not a brawl');
  ok(!(await play(base, t(lang, '*I punch the boy*', '*golpeo al niño*'), [20])).state.combat, lang + ' never against a child');
  r = await play(base, t(lang, '*I attack the wolf with my dagger*', '*ataco al lobo con mi daga*'), [20, 20]); ok(r.state.combat?.human !== true && !r.state.law?.records?.length, lang + ' a beast is no crime');
  const broken = structuredClone(on); broken.combat.left = 9; let threw = false; try { validateState(broken, E.world); } catch { threw = true; } ok(threw, lang + ' a tampered fight is refused');
}
console.log(counter.count + ' fight assertions passed');
