// A private note puts back a clock that ran too far, without the narrator. Synthetic people only.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { epochAt, clockAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { readClockCorrection } from '../server/lib/clock-correction.mjs';
const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', never = { id: 'never', live: false, interpret() { throw new Error('model called'); }, narrate() { throw new Error('model called'); } };
const NOW = 2 * 1440 + 17 * 60 - 5; // day 4, 00:55
const hourOf = m => { const t = (480 + m) % 1440; return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const to = x => { const r = readClockCorrection(x, NOW); return r?.minutes ? hourOf(NOW - r.minutes) : r?.refused ? 'refused' : null; };
for (const [x, want] of [
  ['atrasa el reloj a las 7 de la noche', '19:00'], ['atrasa el reloj a las 7pm', '19:00'], ['el tiempo está mal, deben ser las 7 de la noche', '19:00'], ['corrige la hora: son las 8 pm', '20:00'],
  ['pon el reloj a las siete y media', '19:30'], ['atrasa el tiempo 3 horas', '21:55'], ['rewind the clock to 7 pm', '19:00'], ['the time is wrong, it should be 7:30 pm', '19:30'], ['set the clock to seven', '19:00'], ['turn back the clock two hours', '22:55'],
  ['atrasa el reloj a las 7, deben ser las 7pm', '19:00'], ['si, atrasalo! el tiempo esta todo mal, deben ser las 7pm', '19:00'],
  ['atrasa el reloj a las 9 de la mañana', 'refused'], ['atrasa el reloj 20 horas', 'refused'],
  ['¿qué hora es?', null], ['a qué hora es el baile?', null], ['what time is the ball?', null], ['no atrases el reloj a las 7', null], ['en que momento se hizo tan tarde?', null], ['Nell debe ser la que hable', null], ['cambia el tema, ya es hora', null], ['nos vemos a las 7', null],
]) ok(to(x) === want, x + ' -> ' + to(x));

for (const lang of ['en', 'es']) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  n.met = true; n.softDay = 4; s.location = { placeId: n.placeId, siteId: n.siteId }; s.history.focus = NELL; s.time.elapsedMinutes = NOW; s.purse.bits = 321;
  s.lodging = { placeId: n.placeId, siteId: n.siteId, paidBits: 4, startAt: NOW - 30, expiresAt: NOW - 30 + 2 * 1440, nights: 2, inside: false, guestId: null, invitedId: null };
  s.workDay = { day: 4, minutes: 60, base: 1, bonus: 0 }; s.lastWorkDay = 4; validateState(s, E.world);
  const text = lang === 'es' ? '(atrasa el reloj a las 7 de la noche)' : '(rewind the clock to 7 pm)';
  for (const action of [{ type: 'free', text }, { type: 'direction', text: text.slice(1, -1) }]) {
    ok(E.isLocalClock(s, action), lang + ' decided without a model');
    const r = await E.playTurn({ state: structuredClone(s), action, narrator: never, dice: null }), x = r.state; validateState(x, E.world);
    const c = clockAt(x.time.epoch, x.time.elapsedMinutes); ok(c.dayOfStory === 3 && c.time.hour === 19 && c.time.minute === 0 && r.response.clock.time.hour === 19, lang + ' seven in the evening of the day before');
    ok(x.purse.bits === 321 && x.history.focus === NELL && x.history.turns === s.history.turns + 1 && r.response.narration.includes('19:00'), lang + ' nothing else moves, and it says so');
    ok(x.lodging.expiresAt - x.time.elapsedMinutes === 2 * 1440 && x.workDay.day === 3 && x.workDay.minutes === 60 && x.npcs[NELL].softDay === 3, lang + ' paid nights and daily limits hold');
    ok(x.history.outcomes.at(-1).text[lang].includes('19:00'), lang + ' the DM will know');
  }
  const far = await E.playTurn({ state: structuredClone(s), action: { type: 'free', text: lang === 'es' ? '(atrasa el reloj 20 horas)' : '(turn back the clock 20 hours)' }, narrator: never, dice: null });
  ok(far.state.time.elapsedMinutes === NOW, lang + ' too far is refused in words');
  ok(!E.isLocalClock(s, { type: 'free', text: lang === 'es' ? '"Atrasa el reloj a las 7."' : '"Rewind the clock to 7 pm."' }), lang + ' said aloud, it is only talk');
}
// One note may put the clock back and send home somebody who should have left.
{ const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: 'es', origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 500; s.history.focus = NELL; n.met = true;
  const says = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate() { return { proposal: { narration: 'El muchacho sonríe. "Pim", responde, y se guarda las monedas. Acepta guiarte.', speaker: null, choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
  const { diceRoller } = await import('../server/lib/rng.mjs');
  const h = (await E.playTurn({ state: s, action: { type: 'free', text: '*Contrato al muchacho como guía y le ofrezco 2 Mareas* "¿Cómo te llamas?"' }, narrator: says, dice: diceRoller([10]) })).state; h.time.elapsedMinutes = NOW;
  const pim = Object.values(h.npcs).find(x => x.name.en === 'Pim');
  const r = (await E.playTurn({ state: h, action: { type: 'free', text: '(atrasa el reloj a las 7 de la noche. Pim debía irse a su casa hace rato, vuelve después del mediodía)' }, narrator: never, dice: null }));
  const c = clockAt(r.state.time.epoch, r.state.npcs[pim.id].offDuty.until);
  ok(hourOf(r.state.time.elapsedMinutes) === '19:00' && c.time.hour === 12 && c.dayOfStory === 4 && r.state.party.companions.includes(pim.id) && r.response.narration.includes('Pim'), 'both in one note, back next day at noon');
}
console.log(counter.count + ' clock correction assertions passed');
