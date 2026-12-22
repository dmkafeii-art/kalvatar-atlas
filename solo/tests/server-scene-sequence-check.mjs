// Roleplay with several small acts in one message is a scene, not a list of orders. Synthetic people and
// prose only; no provider call and no real journal.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { isStaging, resolveRejoined } from '../server/lib/engine.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
const t = (lang, en, es) => lang === 'es' ? es : en;
const PROGRAM = /No steps were|No se ejecut|sequence|secuencia|\(\d\)|motor|engine/i;
let seen = null, line = '';
const narrator = { id: 'script', live: false,
  async interpret(ctx) { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { narration: line, speaker: null, choices: [], proposals: [], summary: line }, usage: {} }; } };
const play = (state, text) => { seen = null; return E.playTurn({ state, action: { type: 'free', text }, narrator, dice: diceRoller([10, 10, 10]) }); };
const ledger = s => JSON.stringify([s.purse, s.inventory, s.location, s.lodging ?? null]);

for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.purse.bits = 500;
  line = t(lang, 'The boy grins. "Pim," he answers, and pockets the coins. He agrees to guide you.', 'El muchacho sonríe. "Pim", responde, y se guarda las monedas. Acepta guiarte.');
  const hired = (await play(base, t(lang, '*I hire the boy as our guide and offer him 2 Tides* "What is your name?"', '*Contrato al muchacho como guía y le ofrezco 2 Mareas* "¿Cómo te llamas?"'))).state;
  const pim = Object.values(hired.npcs).find(n => n.name.en === 'Pim');
  ok(pim && hired.party.companions.includes(pim.id), lang + ' setup: a hired guide is along');
  line = t(lang, 'The evening goes on.', 'La noche sigue.');

  // 1. Speak to one person, take leave, cross the room and speak to another, whoever was in focus before.
  for (const focus of [pim.id, NELL]) for (const text of t(lang, [
    '"Order dessert too" *I part ways with Pim and go back to the table with Nell* "Done. Anything else you want to do tomorrow?"',
    '*I say goodbye to Pim and return to the table with Nell*', '*I part ways with Pim and return to Nell*',
  ], [
    '"pidete postre tambien" *me despido de Pim y regreso a la mesa con Nell* "listo. ¿hay algo más que quieras hacer mañana?"',
    '*me despido de Pim y vuelvo con Nell*', '*me despido de Pim, regreso a la mesa y me siento con Nell*',
  ])) {
    const s = structuredClone(hired); s.history.focus = focus;
    const r = await play(s, text), at = lang + ' [' + focus + '] ' + text;
    ok(seen && !PROGRAM.test(r.response.narration), at + ': the scene is told');
    ok(seen.conversation.addressed?.id === NELL && r.state.history.focus === NELL, at + ': the conversation is with the person returned to');
    ok(ledger(r.state) === ledger(s), at + ': nothing is charged or moved');
    ok(r.state.party.companions.includes(pim.id) && r.state.npcs[pim.id].service, at + ': a goodbye in passing does not end the work');
  }
  // 2. Other harmless pairs never come back as a refused plan.
  for (const text of t(lang, ['*I part ways with Pim and go back to our table*', '*I go back to my seat and wait*', '*I part ways and leave the tavern*'],
    ['*me despido de Pim y regreso a nuestra mesa*', '*regreso a mi mesa y espero*', '*me despido y salgo de la taberna*'])) {
    const r = await play(structuredClone(hired), text);
    ok(r.response.action?.id !== 'look:sequence' && !PROGRAM.test(r.response.narration), lang + ' ' + text);
  }
  // 3. On its own, a farewell still means what it did.
  const alone = await play(structuredClone(hired), t(lang, '*I part ways with Pim*', '*me despido de Pim*'));
  ok(!alone.state.party.companions.includes(pim.id), lang + ' an explicit separation still separates');
  // 4. Plans that cost something stay all or nothing, and the refusal is told inside the story.
  for (const text of t(lang, ['I buy bread and attack the innkeeper.', 'I buy bread and go to Nowhere Keep.'], ['compro pan y ataco al posadero', 'compro pan y voy a la Fortaleza Inexistente'])) {
    const r = await play(structuredClone(hired), text);
    ok(r.response.action?.id === 'look:sequence' && ledger(r.state) === ledger(hired), lang + ' nothing is half done: ' + text);
    ok(!PROGRAM.test(r.response.narration), lang + ' no program talk: ' + r.response.narration);
  }
}

// 5. Staging is only the furniture of the room; a district, a bank or a town is still travel.
for (const x of ['regreso a la mesa con Nell', 'vuelvo a mi mesa', 'I go back to our table', 'walk to the window']) ok(isStaging(x), 'staging: ' + x);
for (const x of ['voy a los muelles', 'voy al banco', 'I go to the bank', 'regreso a mi cuarto', 'I go to Tablerock']) ok(!isStaging(x), 'travel: ' + x);
const people = [{ id: 'a', met: true, name: { en: 'Ann Reed', es: 'Ann Reed' } }, { id: 'b', met: false, name: { en: 'Bo', es: 'Bo' } }];
ok(resolveRejoined('*I return to the table with Ann*', people)?.id === 'a', 'returned to by first name');
for (const x of ['"I return to Ann"', '¿regreso con Ann?', 'no regreso con Ann', '*I return to the table with Bo*', 'I go with Ann to the docks']) ok(!resolveRejoined(x, people), 'not a return: ' + x);
console.log(counter.count + ' scene sequence assertions passed');
