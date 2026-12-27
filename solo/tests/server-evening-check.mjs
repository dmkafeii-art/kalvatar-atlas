// A night out for two, in the player's own words. Invented people only; no provider call.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { normalizeNarrative } from '../character.mjs';
import { spentMinutes, minutesBeforeTalk } from '../server/lib/scene-time.mjs';

const waits = [['Espero hasta después del mediodía. "Hola"', 32], ['I wait until after noon. "Hi"', 32], ['Le digo que espero una hora', null], ['I tell her I will wait an hour', null], ['Le pregunto si espera una hora', null], ['"Espero una hora"', null]];
const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en, H = 60;
for (const [s, now, want] of [['*bailamos una hora entera*', 20 * H, 60], ['*we dance for two hours*', 20 * H, 120], ['*caminamos media hora*', 9 * H, 30], ['*esperamos hasta el atardecer*', 10 * H, 480], ['*we wait until midnight*', 22 * H, 120], ['*paseamos por el muelle hasta tarde*', 20 * H, 180], ['*bailamos toda la noche*', 21 * H, 300], ['*descansamos un buen rato*', 9 * H, 45], ['*esperamos hasta el amanecer*', 2 * H, 240], ['*caminamos una hora y media*', 9 * H, 90]]) ok(spentMinutes(s, now) === want, s + ' → ' + spentMinutes(s, now));
for (const s of ['"bailemos una hora"', '¿caminamos una hora?', '*bailamos*', '*recuerdo que hace una hora caminamos*', '*caminamos desde hace una hora*', '*paseamos y en una hora vuelvo*', '*una hora antes de dormir*', '*la miro toda la noche*', '*esperamos hasta el atardecer*']) ok(spentMinutes(s, 19 * H) === null, 'no time in: ' + s + ' → ' + spentMinutes(s, 19 * H));

for (const [s, want] of waits) ok(minutesBeforeTalk(s, 11 * H + 33) === want, 'before talk: ' + s + ' → ' + minutesBeforeTalk(s, 11 * H + 33));
let seen = null, reply = {}, pick = null;
const narrator = { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: pick, intent: 'test', check: null }, usage: {} }; },
  async narrate(ctx) { seen = ctx; return { proposal: { speaker: null, choices: [], proposals: [], summary: 'x', narration: 'Nell.', ...reply }, usage: {} }; } };
const play = async (state, text, dice = [20, 20, 20]) => { seen = null; const r = await E.playTurn({ state: structuredClone(state), action: { type: 'free', text }, narrator, dice: diceRoller(dice) }); validateState(r.state, E.world); return r; };

for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  const nell = base.npcs[NELL];
  base.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; nell.status = 'companion'; base.party.companions = [NELL]; base.history.focus = NELL; base.purse.bits = 500;
  base.preferences = normalizeNarrative({ rating: 'mature', romance: 'private', adultPlayer: true, adultCharacter: true }); nell.bond = { stage: 'together', since: 1, moments: 0 };
  let r = await play(base, t(lang, '*we go back to the inn*', '*regresamos a la posada*'));
  const inn = r.state;
  ok(r.record.affordance === 'shop:inn' && !/\bos\b|áis|éis/.test(r.response.narration), lang + ' into the inn, in plain Spanish: ' + r.response.narration);
  reply = { proposals: [{ type: 'time', minutes: 45 }] };
  r = await play(inn, t(lang, '*we dance for an hour*', '*bailamos una hora*'));
  ok(r.response.delta.minutes === 60 && /60 minutes/.test(seen.resolution.timePassed), lang + ' an hour of dancing, counted once');
  reply = {};
  for (const ask of t(lang, ['"a room for the two of us, please"', '"can we have a room?"', 'I want a room for tonight'], ['"quiero un cuarto para los dos"', '"¿nos das una habitación?"', '*pido una habitación*'])) {
    r = await play(inn, ask); ok(r.state.purse.bits === inn.purse.bits && r.response.choices.some(c => c.id === 'deal:confirm') && /Nell/.test(r.response.narration), lang + ' a price for two, nothing paid: ' + ask + ' → ' + r.response.narration);
  }
  for (const no of t(lang, ['*I look around the room*', '"I do not want a room"', '*I think about my room back home*'], ['*miro la habitación*', '"no quiero un cuarto"', '*pienso en mi cuarto de niño*'])) ok(!(await play(inn, no)).state.history.deal, lang + ' not a request: ' + no);
  r = await play(inn, t(lang, '*I rent a room for the two of us*', '*alquilo un cuarto para los dos*'));
  const paid = r.state; ok(paid.lodging?.guests?.includes(NELL) && r.response.choices.some(c => c.id === 'lodging:return:' + NELL), lang + ' paid for both, and the way up is for both');
  for (const up of t(lang, ['*we go up to our room*', '*we sleep until morning*'], ['*subimos a la habitación*', '*dormimos abrazados hasta la mañana*'])) { r = await play(paid, up); ok(r.state.lodging.inside && r.state.lodging.guestId === NELL, lang + ' they go up together: ' + up); }
  const night = r.state; night.time.elapsedMinutes = paid.time.elapsedMinutes + 13 * H;
  r = await play(night, t(lang, '*we sleep in each other\'s arms until morning*', '*nos dormimos abrazados hasta la mañana*'));
  ok(r.record.affordance === 'lodging:morning' && r.response.clock.time.hour === 6, lang + ' and wake at the first bell');
  ok(!r.response.choices.some(c => c.id.startsWith('dismiss:')) && E.affordances(r.state).some(a => a.id === 'dismiss:' + NELL), lang + ' nobody suggests sending a partner away');

  r = await play(base, t(lang, '*I steal a purse from a merchant*', '*le robo la bolsa a un mercader*')); ok(/Tide|Marea|Bit|Ola/.test(r.response.narration), lang + ' what was taken is always told');
  // The real interpreter reads "I wait an hour. 'Nell, ...?'" as talk: the hour still goes by first.
  pick = 'talk:' + NELL;
  r = await play(base, t(lang, 'I wait an hour, until after the noon bell. "Nell, how did it go?"', 'Espero una hora, hasta después de la campana del mediodía. "Nell, ¿cómo te fue?"'));
  ok(r.record.affordance === pick && r.response.delta.minutes >= 60 && r.response.delta.minutes <= 62 && /60 minutes/.test(seen.resolution.timePassed), lang + ' the wait, then the talk: ' + r.response.delta.minutes);
  r = await play(base, t(lang, '"Nell, wait an hour for me."', '"Nell, espérame una hora."')); ok(r.response.delta.minutes <= 2 && !seen.resolution.timePassed, lang + ' only said: ' + r.response.delta.minutes);
  pick = null;
  r = await play(base, t(lang, '*I punch the drunk*', '*golpeo al borracho*')); ok(/mercy|merced/.test(r.response.narration), lang + ' and how a fight stands');
  r = await play(r.state, t(lang, '*I walk away*', '*me voy*')); ok(!r.state.combat, lang + ' walking away spares them');
}
console.log(counter.count + ' evening assertions passed');
