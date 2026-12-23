// What a player says in passing is never taken for an order, and what they agree or ask is never lost.
// Synthetic people and prose only; no provider call and no real journal.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { validateState } from '../server/lib/state.mjs';
import { isQuestion, takeAside } from '../server/lib/continuity.mjs';
import { readDeferred, addDebt, payDebts } from '../server/lib/debts.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
const t = (lang, en, es) => lang === 'es' ? es : en;
const PROGRAM = /No steps were|No se ejecut|sequence|secuencia|sellers have|Los vendedores de ropa|clothing shop|tienda de ropa|Nothing was consumed|No consumiste|not changed clothes|No te has cambiado/i;
let seen = null, reply = {};
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'x', ...reply }, usage: {} }; } };
const play = (state, action) => { seen = null; return E.playTurn({ state: structuredClone(state), action: typeof action === 'string' ? { type: 'free', text: action } : action, narrator, dice: diceRoller([10, 10, 10]) }); };
const pick = choiceId => ({ type: 'choice', choiceId });

for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; base.history.focus = NELL; base.purse.bits = 5000;
  reply = { narration: t(lang, 'The moment goes on.', 'El momento sigue.') };
  const places = { street: base };
  const inn = E.affordances(base).find(a => a.id === 'shop:inn' && a.available), room = E.affordances(base).find(a => a.id === 'lodging:rent' && a.available);
  if (inn) places.inn = (await play(base, pick(inn.id))).state;
  if (room) places.room = (await play(base, pick(room.id))).state;
  ok(Object.keys(places).length >= 2, lang + ' setup: more than one kind of place');

  // 1. Everyday roleplay in every kind of place: told as a scene, at no cost, with no shop or program talk.
  const scenes = t(lang, [
    '"I need something from you..." *I brush a crumb from her shirt*', '*I straighten my coat* "I want to remember this evening."',
    '"Why do you think I hold back?" *I look at the warehouse, my sleeves rolled and my shirt open at the collar*', '*I take off my boots and sit by the fire*',
    '"The tailor can come later, let us rest."', '*I take the coat and hang it by the door*', '*I take a sip and look at the harbor*', '*I drink a gulp of wine*', '"I found where I belong." *I fold his jacket over the chair, dress and all*',
    '*I take a bite, laugh and lean back in my chair*', '*I go back to my seat and look at her*',
  ], [
    '"necesito algo de ti..." *le quito una miga de la camisa*', '*me acomodo el abrigo* "quiero recordar esta noche."',
    '"¿por qué crees que me contengo?" *miro el almacén, con la camisa abierta en el cuello*', '*me quito las botas y me siento junto al fuego*',
    '"el sastre puede venir después, ahora descansemos"', '*me llevo el abrigo al hombro*', '*bebo un sorbo y miro el puerto*', '*bebo un trago de vino*', '"necesito vender algo que traje conmigo.."',
    '*como un bocado, me río y me recuesto en la silla*', '*vuelvo a mi asiento y la miro*',
  ]);
  for (const [where, state] of Object.entries(places)) for (const text of scenes) {
    const r = await play(state, text), at = lang + ' ' + where + ': ' + text;
    ok(!PROGRAM.test(r.response.narration), at + ' → ' + r.response.narration);
    ok(r.state.purse.bits === state.purse.bits && JSON.stringify(r.state.inventory) === JSON.stringify(state.inventory) && r.response.delta.location === null, at + ': costs nothing');
  }
  // A real request still finds the sellers.
  for (const text of t(lang, ['Where can I buy clothes?', 'I am looking for a tailor', 'I need a new outfit'], ['¿Dónde puedo comprar ropa?', 'busco un sastre', 'necesito un traje nuevo'])) {
    const r = await play(base, text);
    ok(/clothing|ropa|garment|prenda/i.test(r.response.narration), lang + ' shopping still works: ' + text + ' → ' + r.response.narration);
  }

  // 2. A question to the GM beside the roleplay is answered apart, and stays out of the story's memory.
  const ask = t(lang, '"Shall we sit?" (question: have I paid the porter already?)', '"¿Nos sentamos?" (pregunta: ¿ya le pagué al cargador?)');
  const label = t(lang, '[GM: ', '[DM: '), answer = t(lang, 'Yes, he was paid.', 'Sí, ya cobró.'), scene = t(lang, 'Nell pulls out a chair.', 'Nell acerca una silla.');
  for (const [how, given] of Object.entries({ field: { narration: scene, aside: answer }, inline: { narration: scene + ' [GM: ' + answer + ']' } })) {
    reply = given;
    const r = await play(base, ask);
    ok(r.response.narration === scene + '\n\n' + label + answer + ']', lang + ' ' + how + ': answered apart: ' + r.response.narration);
    ok(!JSON.stringify(r.state.history).includes(answer), lang + ' ' + how + ': no NPC and no recap hears it');
  }
  const prompt = buildPrompt('narrate', seen);
  ok(prompt.system.length <= BUDGET.narrate.system && /out_of_character_rule/.test(prompt.turn), lang + ' the GM is told where to answer');
  reply = { narration: scene };
  ok((await play(base, ask)).response.narration.includes(label), lang + ' a question is never dropped in silence');
  ok((await play(base, t(lang, '"Hello" (haha)', '"Hola" (jaja)'))).response.narration === scene, lang + ' a passing remark needs no answer');
  reply = { narration: scene + t(lang, ' [GM: the hire was not recorded in the game state.]', ' [GM: la contratación no quedó registrada en el estado del juego.]') };
  ok(!/game state|estado del juego/.test((await play(base, ask)).response.narration), lang + ' talk about records still stays out');

  // 3. A fee agreed for later is remembered once, shown to the GM, and paid once.
  reply = { speaker: NELL, narration: t(lang, '"Agreed. Two Anchors and two Tides, payable within seven days of my report," says Nell.', '«De acuerdo. Dos Anclas y dos Mareas, a pagar dentro de siete días», dice Nell.'), speech: [{ index: 0, npc: NELL }] };
  let r = await play(base, t(lang, '"Yes, go ahead."', '"Sí, adelante."')), owed = r.state;
  ok(owed.debts?.length === 1 && owed.debts[0].bits === 220 && owed.purse.bits === 5000, lang + ' the promise is saved and nothing is charged yet');
  ok(/2 (?:Anchors|Anclas) \+ 2 (?:Tides|Mareas)/.test(r.response.narration), lang + ' the player sees what is left to pay');
  validateState(owed, E.world);
  owed = (await play(owed, t(lang, '"Yes, go ahead."', '"Sí, adelante."'))).state;
  ok(owed.debts.length === 1, lang + ' repeating the terms does not double it');
  reply = { narration: scene };
  await play(owed, t(lang, '"Lovely evening."', '"Qué linda noche."'));
  ok(seen.debts[0].bits === 220 && seen.debts[0].daysLeft === 7 && /"debts"/.test(buildPrompt('narrate', seen).turn), lang + ' the GM can answer about it');
  const offer = E.affordances(owed).find(a => a.id.startsWith('debt:'));
  for (const action of [pick(offer.id), t(lang, '*I pay Nell what I owe her*'.replace(' her', ''), '*le pago a Nell lo que le debo*'), t(lang, '*I pay Nell 2 Anchors and 2 Tides*', '*le pago 2 Anclas y 2 Mareas a Nell*')]) {
    r = await play(owed, action);
    ok(r.state.purse.bits === 4780 && !r.state.debts, lang + ' paid once and closed: ' + JSON.stringify(action));
    ok(!E.affordances(r.state).some(a => a.id.startsWith('debt:')), lang + ' and not asked again');
  }
  const poor = structuredClone(owed); poor.purse.bits = 10;
  ok(E.affordances(poor).find(a => a.id.startsWith('debt:')).available === false, lang + ' not payable without the coins');
  // What the player only asks about, or refuses, is not a promise.
  reply = { speaker: NELL, narration: t(lang, '"Agreed. Two Anchors, payable within seven days," says Nell.', '«De acuerdo. Dos Anclas, a pagar dentro de siete días», dice Nell.') };
  for (const text of t(lang, ['How much would it cost?', "I don't agree."], ['¿Cuánto costaría?', 'No quiero.'])) ok(!(await play(base, text)).state.debts, lang + ' no promise: ' + text);
}

ok(readDeferred('"Agreed. I will pay you two Tides tomorrow," he says.') === null, 'coins owed to the player are not a debt');
ok(readDeferred('"Two Anchors, payable within seven days?"') === null, 'an open proposal is not a debt');
ok(readDeferred('"Agreed. That is two Tides."') === null, 'a price due now is not a debt');
const s = { time: { elapsedMinutes: 0 } }, npc = { id: 'n', name: { en: 'N', es: 'N' } };
addDebt(s, npc, { bits: 100, days: null }, 1); payDebts(s, 'n', 40); ok(s.debts[0].bits === 60, 'part payment counts'); payDebts(s, 'other', 60); ok(s.debts[0].bits === 60, 'only to that person');
for (const x of ['que hace Ana ahi', 'pregunta, ya pague?', 'where is Ann', '¿es de noche?']) ok(isQuestion(x), 'question: ' + x);
for (const x of ['que bueno jaja', 'como amigos', 'soy alto', 'sabes? me gusta']) ok(!isQuestion(x), 'remark: ' + x);
ok(takeAside({ narration: 'A (smiling) B' }).aside === null, 'ordinary parentheses are prose');
console.log(counter.count + ' roleplay safety assertions passed');
