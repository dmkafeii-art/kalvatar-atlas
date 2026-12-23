// Nobody is locked in: leaving in the middle of a scene works, and indoors the way out is always in sight.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { spokenExit } from '../server/lib/exits.mjs';
const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', pick = (l, en, es) => l === 'es' ? es : en;
let seen = null, wish = null;
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: wish, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration: 'x.', speaker: null, choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = async (s, a) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) }); validateState(r.state, E.world); return r; };
for (const lang of ['en', 'es']) {
  const s0 = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s0.npcs[NELL];
  n.met = true; n.status = 'companion'; s0.party.companions.push(NELL); s0.location = { placeId: n.placeId, siteId: n.siteId }; s0.history.focus = NELL; s0.purse.bits = 500; s0.time.elapsedMinutes = 11 * 60;
  const enter = E.affordances(s0).find(a => a.available && a.shopVerb === 'enter' && a.venueKind === 'inn'), arrived = await play(s0, { type: 'choice', choiceId: enter.id }), inn = arrived.state;
  ok(inn.history.publicInn && arrived.response.choices.some(c => c.id === 'shop:leave'), lang + ' the way out is offered on arrival');
  inn.history.focus = NELL; inn.history.lastExchange = null;
  const chat = await play(inn, '"Mmm."'); ok(chat.response.choices.length <= 5 && chat.response.choices.some(c => c.id === 'shop:leave') && chat.response.choices.some(c => c.id.startsWith('talk:')), lang + ' and after any line of talk');
  for (const line of pick(lang, [
    '*I take her hand and we leave the inn* "Lead the way."', '"Shall we?" *I offer her my arm and we step outside*', 'Leave the inn', '*we go for a walk*', '(we leave the inn for a walk, she leads)', '*I smile* "Come." *we walk out into the night, letting her guide me*',
  ], [
    '*tomo su mano y salimos de la posada* "Guíame tú."', '"Vamos" *le ofrezco mi brazo y salimos a pasear por la Vuelta, dejando que ella guíe*', 'Sal de la posada', '*salimos a caminar*', '(quiero salir de la posada con Nell y empezar el paseo, ella guía)', '"¿Lista?" *salgo con ella a la calle*',
  ])) for (const guess of [null, 'talk:' + NELL, 'shop:leave']) {
    wish = guess; const r = await play(inn, line);
    ok(!r.state.history.publicInn && r.state.party.companions.includes(NELL) && r.state.history.focus === NELL && r.response.delta.minutes === 2 && r.state.purse.bits === inn.purse.bits, lang + ' out together: ' + line + ' / ' + guess);
  }
  wish = null;
  const dir = await play(inn, { type: 'direction', text: pick(lang, 'We leave the inn and start our walk', 'Salimos de la posada y empezamos el paseo') }); ok(!dir.state.history.publicInn, lang + ' a private suggestion that leaves is the act itself');
  for (const line of pick(lang, ['"Later we leave the inn."', '*I watch people leave the inn*', '(it does not let me leave the inn)', '(how do I leave the inn?)', 'We leave the inn tomorrow', '*we do not leave the inn yet*'],
    ['"Luego salimos de la posada."', '*miro a la gente que sale de la posada*', '(no me deja salir de la posada)', '(¿cómo salgo de la posada?)', '*mañana salimos de la posada temprano*', '*todavía no salimos de la posada*'])) ok((await play(inn, line)).state.history.publicInn, lang + ' stays: ' + line);
  // From the rented room.
  const room = (await play(inn, { type: 'choice', choiceId: 'lodging:rent' })).state; ok(room.lodging.inside, lang + ' in the room');
  const seenRoom = await play(room, '"Mmm."'); ok(seenRoom.response.choices.some(c => c.id === 'lodging:leave'), lang + ' the room shows its door');
  const hall = await play(room, pick(lang, '*I yawn and leave my room* "Food."', '*bostezo, salgo de la habitación y bajo a comer* "Comida."')); ok(!hall.state.lodging.inside && hall.state.history.publicInn, lang + ' down to the common room');
  const street = await play(room, pick(lang, '*I yawn and leave the inn*', '*bostezo y salgo de la posada*')); ok(!street.state.lodging.inside && !street.state.history.publicInn && street.state.lodging.nights === room.lodging.nights, lang + ' or straight to the street, the room still paid');
}
for (const x of ['salimos del cuarto de la reina con prisa y sin ruido', 'dejo la posada a mi izquierda', 'we leave the table', 'I leave a tip', 'salimos ganando', 'sale a pasear', 'si salimos de la posada', 'walk out the plan']) ok(spokenExit(x) !== 'street', 'not a way out to the street: ' + x);
console.log(counter.count + ' exit assertions passed');
