// Walking through doors: every ordinary way of going down, out or in, thumb slips included; what is refused, asked,
// planned or about something else moves nobody; and a correct reading is never vetoed as a price question.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { mendPlaces } from '../server/lib/exits.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
let pick = null, line = 'The evening goes on around you, unhurried, and somebody laughs at the far table.';
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: pick, intent: 'test', check: null }, usage: {} }; }, async narrate() { return { proposal: { speaker: null, narration: line, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const run = async (s, a) => (await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : { type: 'choice', choiceId: a.id }, narrator, dice: diceRoller([10]) })).state;
const where = s => s.lodging?.inside ? 'room' : s.history.publicInn ? 'hall' : s.history.clothingShop ? 'shop' : 'street';
const CASES = {
  es: {
    room: { hall: ['*Nell y yo salimos del cuanto y bajamos*', '*bajamos*', 'bajamos juntos', '«Vamos abajo, Nell»', 'nos vestimos y bajamos a buscar a Didi', '*tomo a Nell de la mano y la llevo abajo*', 'salgamos', '*salimos*', 'vamos a ver a Didi abajo', 'ya vamos, Didi nos espera abajo', 'volvemos al salón', 'salimos de la habitasion'], street: ['salimos de la posada', '*salimos a la calle*'],
      room: ['No quiero bajar', '¿Bajamos?', 'Hablamos de bajar luego', '*bajo la mirada*', '*le bajo la cremallera del vestido*', '*salgo de la cama*', 'bajo la voz', 'Más tarde bajamos', 'Nell baja la voz', 'la beso y bajo mis manos'] },
    hall: { street: ['*salimos*', 'salimos de la pozada', 'vamos afuera', 'nos vamos', '*Nell y yo salimos de la taverna*', 'vámonos de aquí', 'caminamos hacia el puerto'], hall: ['No salimos todavía', '*salgo de dudas*', 'El puerto huele a sal', 'bajo la voz'] },
    shop: { street: ['*salimos de la tienda*', '*salimos*', 'salgo de la teinda'], shop: ['No me voy'] },
    street: { hall: ['entramos a la posada', '*Nell y yo entramos a la pozada*'], shop: ['entramos a la tienda de ropa'], street: ['La posada está llena'] },
  },
  en: {
    room: { hall: ['*Nell and I go downstairs*', 'We head down together', "\"Let's go downstairs, Nell\"", '*I take her downstairs*', 'we leave the room'], street: ['we leave the inn', "let's go outside"], room: ["I don't want to go down", 'Shall we go down?', 'I lower my voice', 'Later we go downstairs'] },
    hall: { street: ['We walk to the harbor', "let's go out of here"], hall: ['The harbor smells of salt'] },
  },
};
for (const [lang, rooms] of Object.entries(CASES)) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 900; n.met = true; n.status = 'companion'; s.party.companions.push(NELL); s.history.focus = NELL;
  const hall = await run(s, { id: 'shop:inn' }), from = { street: s, hall, room: await run(hall, { id: 'lodging:rent' }), shop: await run(s, { id: 'shop:clothing' }) };
  for (const [a, dest] of Object.entries(rooms)) for (const [b, lines] of Object.entries(dest)) for (const x of lines) { const r = await run(from[a], x); ok(where(r) === b, `${lang} ${a} to ${b}, got ${where(r)}: ${x}`); ok(r.purse.bits === from[a].purse.bits && !r.npcs[NELL].offDuty, lang + ' free, and Nell comes along: ' + x); }
  // The model understood; the engine must not call it a price question.
  pick = 'lodging:leave'; ok(where(await run(from.room, lang === 'es' ? 'Cuanto antes nos vayamos, mejor' : 'I know how much you like the fire, out we go')) === 'hall', lang + ' a right reading is not vetoed');
  ok(where(await run(from.room, lang === 'es' ? '¿Cuánto cuesta otra noche?' : 'How much is another night?')) === 'room', lang + ' a real question still is'); pick = null;
}
for (const [a, b] of [['salimos del cuanto', 'salimos del cuarto'], ['a la pozada', 'a la posada'], ['de la abitacion', 'de la habitación']]) ok(mendPlaces(a) === b, 'mended: ' + a);
for (const x of ['¿Cuánto cuesta?', 'en cuanto llegue', 'el cuatro de Orram', 'la semana pasada', 'la cuarta puerta', 'le cuento el cuento', 'un cuadro', 'la puerta', 'el puerto', 'la tienes', 'el cuarzo']) ok(mendPlaces(x) === x, 'left alone: ' + x);
console.log(counter.count + ' transition assertions passed');
