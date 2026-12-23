// Hired people go home when told and come back when agreed; talk does not eat the night. Synthetic people only.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt, clockAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { takesTime } from '../server/lib/scene-time.mjs';
import { returnAt, sentHome } from '../server/lib/off-duty.mjs';
const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
let seen = null, reply = {};
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { narration: 'x.', speaker: null, choices: [], proposals: [], summary: 'x', ...reply }, usage: {} }; } };
const play = async (state, a) => { const r = await E.playTurn({ state: structuredClone(state), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) }); validateState(r.state, E.world); return r; };
for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = base.npcs[NELL];
  n.met = true; base.location = { placeId: n.placeId, siteId: n.siteId }; base.history.focus = NELL; base.purse.bits = 500;
  reply = { narration: t(lang, 'The boy grins. "Pim," he answers, and pockets the coins. He agrees to guide you.', 'El muchacho sonríe. "Pim", responde, y se guarda las monedas. Acepta guiarte.') };
  const hired = (await play(base, t(lang, '*I hire the boy as our guide and offer him 2 Tides* "What is your name?"', '*Contrato al muchacho como guía y le ofrezco 2 Mareas* "¿Cómo te llamas?"'))).state;
  const pim = Object.values(hired.npcs).find(x => x.name.en === 'Pim').id; ok(hired.party.companions.includes(pim), lang + ' setup');
  hired.time.elapsedMinutes = 14 * 60; hired.history.focus = NELL; reply = {}; // ten at night
  const away = s => Boolean(s.npcs[pim].offDuty) && s.party.companions.includes(pim) && Boolean(s.npcs[pim].service);

  const bye = await play(hired, t(lang, '*I say goodbye to Pim and return to the table with Nell* "He will meet us after noon."', '*me despido de Pim y regreso a la mesa con Nell* "Pim nos busca después del mediodía."'));
  ok(away(bye.state) && bye.state.history.focus === NELL, lang + ' he goes home, still hired, and Nell answers');
  ok(/goes home now/.test(seen.resolution.leaving), lang + ' the DM is told');
  const talk = await play(bye.state, '"Mmm."');
  ok(seen.companions.find(c => c.id === pim).present === false && !seen.npcs.some(x => x.id === pim), lang + ' he is not in the next scene');
  const due = clockAt(hired.time.epoch, bye.state.npcs[pim].offDuty.until).time; ok(due.hour === 12, lang + ' back at the hour agreed');
  const noon = structuredClone(talk.state); noon.time.elapsedMinutes = bye.state.npcs[pim].offDuty.until;
  const back = await play(noon, '"Mmm."'); ok(!back.state.npcs[pim].offDuty && seen.resolution.authored?.includes('Pim'), lang + ' he joins again and the DM is told');
  const call = E.affordances(bye.state).find(a => a.id === 'approach:' + pim); ok(call?.available !== false && !(await play(bye.state, { type: 'choice', choiceId: call.id })).state.npcs[pim].offDuty, lang + ' or when sent for');

  const abroad = structuredClone(noon); abroad.npcs[pim].offDuty.placeId = 'elsewhere'; const still = await play(abroad, '"Mmm."');
  ok(away(still.state) && !E.affordances(still.state).some(a => a.id === 'approach:' + pim), lang + ' nobody crosses the sea alone');
  const ended = (await play(still.state, { type: 'choice', choiceId: 'dismiss:' + pim })).state; ok(!ended.party.companions.includes(pim) && !ended.npcs[pim].offDuty, lang + ' and can be let go from afar');

  const fix = await play(hired, t(lang, '(what!? Pim should have gone home long ago! and when did it get so late?)', '(what!? pim debia ir a su casa hace rato! y en que momento se hizo tan tarde?)'));
  ok(away(fix.state) && fix.response.delta.minutes === 0, lang + ' a private correction is applied and takes no time');
  ok(!away((await play(hired, t(lang, '(where is Pim?)', '(¿dónde está Pim?)'))).state), lang + ' a question corrects nothing');
  ok(!(await play(hired, t(lang, '"See you tomorrow, Nell."', '"Hasta mañana, Nell."'))).state.npcs[pim].offDuty, lang + ' words for somebody else send nobody home');

  // Time.
  reply = { proposals: [{ type: 'time', minutes: 45 }] };
  ok((await play(hired, t(lang, '"You look lovely."', '"Te ves hermosa."'))).response.delta.minutes === 2, lang + ' one line of talk is two minutes, whatever the narrator adds');
  ok((await play(hired, t(lang, '*we talk for an hour*', '*hablamos durante una hora*'))).response.delta.minutes === 50, lang + ' unless the player lets time pass');
}
ok(returnAt('see you tomorrow', 14 * 60) === 24 * 60, 'next morning by default'); ok(returnAt('', 23 * 60 + 30) - (23 * 60 + 30) >= 180, 'never at once');
ok(!sentHome('me despido de Ana', [{ id: 'a', status: 'companion', name: { en: 'Ana', es: 'Ana' } }], 'a').length, 'a companion without a job is not sent home');
const Pim = [{ id: 'p', status: 'companion', service: {}, name: { en: 'Pim', es: 'Pim' } }], goes = (x, o) => sentHome(x, Pim, 'p', o).length === 1;
for (const x of ['Hasta mañana.', 'Ven mañana, después del mediodía.', 'Pim, vete a descansar', 'Ya puedes irte a casa', 'Go home, Pim.', 'You can go now.', 'Pim, see you tomorrow']) ok(goes(x), 'goes: ' + x);
for (const x of ['Me quedo aquí hasta mañana.', 'I want to go home.', 'We go home together.', 'You can go first.', 'El barco vuelve mañana.', 'No te vayas todavía.', 'Descansamos hasta mañana']) ok(!goes(x), 'stays: ' + x);
for (const x of ['why is Pim not here?', '¿por qué Pim no está aquí?', '¿Pim se fue?', 'Pim left the sword']) ok(!goes(x, { note: true }), 'asks or tells something else: ' + x);
for (const x of ["Pim isn't here", 'Pim ya se fue', 'Pim should have gone home!?']) ok(goes(x, { note: true }), 'corrects: ' + x);
ok(takesTime('*paseamos por el muelle* "Qué noche."') && takesTime('*we dance*') && !takesTime('"Luego bailamos hasta el amanecer."') && !takesTime('*le sonrío* "Gracias."'), 'what is done takes time, not what is said');
console.log(counter.count + ' off duty assertions passed');
