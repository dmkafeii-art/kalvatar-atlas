// Going to sleep in ordinary words moves the clock, and only that does. Invented people; the GM is simulated.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { bedtime, sleepMinutes } from '../server/lib/bedtime.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', t = (l, en, es) => l === 'es' ? es : en;
const WANT = {
  sleep: ['Nos vamos a dormir', 'Buenas noches, Nell. *apago la lámpara*', 'Me duermo', 'beso a Nell y nos quedamos dormidos', 'We go to sleep', 'I kiss her and fall asleep', 'Good night, Nell. *I put out the lamp*', 'I take her hand and go to bed'],
  dawn: ['Me acuesto a dormir hasta mañana', 'Dormimos abrazados hasta el amanecer', 'Despertamos al día siguiente', 'I go to bed until morning', 'We wake up the next day', 'Dormimos toda la noche'],
  nap: ['Me echo una siesta', 'I take a nap'],
};
for (const [kind, lines] of Object.entries(WANT)) for (const x of lines) ok(bedtime(x) === kind, kind + ': ' + x + ' → ' + bedtime(x));
for (const x of ['No me duermo', 'no puedo dormir', 'la veo dormir', '"Vamos a dormir"', '¿Nos vamos a dormir?', 'quiero dormir contigo', 'antes de dormir hablo con Nell', 'apago la lámpara y la beso', 'Buenas noches, señor. *me siento a la mesa*', 'dormimos poco anoche', 'mañana dormimos', 'me levanto y bajo a desayunar', 'I watch her sleep', 'before we go to sleep I ask her something', 'me acuesto a su lado y la beso', 'I lie down next to her', 'finjo que me duermo', 'I pretend to fall asleep']) ok(bedtime(x) === null, 'not going to sleep: ' + x + ' → ' + bedtime(x));
ok(sleepMinutes('sleep', 21 * 60) === 540 && sleepMinutes('sleep', 60) === 480 && sleepMinutes('dawn', 60) === 300 && sleepMinutes('nap', 0) === 60, 'a night ends at the first bell');

let seen;
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration: 'The lamps sway over the water.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const act = async (s, action) => { seen = null; const r = await E.playTurn({ state: structuredClone(s), action, narrator: dm, dice: diceRoller([12, 12, 12]) }); validateState(r.state, E.world); return r; };
const say = (s, text) => act(s, { type: 'free', text }), pick = (s, choiceId) => act(s, { type: 'choice', choiceId });
const mins = (a, r) => r.state.time.elapsedMinutes - a.time.elapsedMinutes;
for (const lang of ['es', 'en']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = base.npcs[NELL];
  n.placeId = 'goldwind'; n.siteId = base.location.siteId; n.met = true; n.status = 'companion'; base.party.companions = [NELL]; base.history.focus = NELL; base.purse.bits = 500;
  const hour = E.playerView(base).clock.time.hour; base.time.elapsedMinutes += (21 - hour) * 60;
  const inn = (await pick(base, 'shop:inn')).state, room = (await pick(inn, 'lodging:rent')).state;
  for (const line of [t(lang, 'We go to sleep', 'Nos vamos a dormir'), t(lang, 'Good night, Nell. *I put out the lamp*', 'Buenas noches, Nell. *apago la lámpara*')]) {
    const r = await say(room, line); ok(r.record.affordance === 'lodging:morning' && r.response.clock.time.hour === 6, lang + ' asleep until the first bell: ' + line);
  }
  let r = await say(room, t(lang, 'I take a nap', 'Me echo una siesta')); ok(mins(room, r) === 60 && r.record.affordance == null, lang + ' a nap is an hour');
  r = await say(inn, t(lang, 'We go to sleep', 'Nos vamos a dormir')); ok(mins(inn, r) < 10 && /no room is paid/.test(seen.resolution.no_bed), lang + ' nobody sleeps at the counter');
  r = await say(base, t(lang, 'We sleep until dawn', 'Dormimos hasta el amanecer')); ok(r.response.clock.time.hour === 6 && r.state.purse.bits === 500, lang + ' under the sky the night goes by too');
  r = await say(room, t(lang, 'I pay for another night', 'Pago otra noche')); ok(r.state.purse.bits === room.purse.bits && /downstairs/.test(seen.resolution.room_counter), lang + ' another night is paid downstairs');
  r = await say(base, t(lang, '"How much is a room?"', '"¿Cuánto cuesta un cuarto?"')); ok(!seen && new RegExp(t(lang, '1 Tide', '1 Marea')).test(r.response.narration), lang + ' the price of a room is known in the street');
  r = await say(base, t(lang, 'I rent a room for two', 'Alquilo una habitación para dos')); ok(r.state.lodging && r.state.purse.bits === 490, lang + ' a room for two is a room');
  r = await say(room, t(lang, 'I get up and go down to breakfast', 'Me levanto y bajo a desayunar')); ok(r.record.affordance === 'lodging:leave', lang + ' down to breakfast is out of the room');
}
console.log(counter.count + ' bedtime assertions passed');
