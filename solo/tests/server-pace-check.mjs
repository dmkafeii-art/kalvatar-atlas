// A day long enough to live in, and a suggestion box that does what it is told. Kafeii, 25 December 2026: "a couple of
// lines take ten minutes, the day is over and I did nothing"; "I want to write 'let's go to the shoe shop' there and she does it".
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { statesAct } from '../server/lib/bound.mjs';
import { takesTime } from '../server/lib/scene-time.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell';
let pick = null, extra = [], n = 0, seen = null;
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: pick, intent: 'test', check: null }, usage: {} }; }, async narrate(ctx) { seen = ctx; n++; return { proposal: { speaker: null, narration: `Something small and new happens by the water, number ${n}, and somebody laughs.`, speech: [], choices: [], proposals: extra, summary: 'x' }, usage: {} }; } };
const play = (s, a) => E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) });
const suggest = text => ({ type: 'direction', text }), tap = id => ({ type: 'choice', choiceId: id }), where = s => s.lodging?.inside ? 'room' : s.history.publicInn ? 'hall' : s.history.clothingShop ? 'shop' : 'street';
for (const lang of ['es', 'en']) {
  const t = (es, en) => lang === 'es' ? es : en, s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), who = s.npcs[NELL];
  s.location = { placeId: who.placeId, siteId: who.siteId }; s.purse.bits = 900; who.met = true; who.status = 'companion'; s.party.companions.push(NELL); s.history.focus = NELL;
  // The teller always asks for an hour more; a line is still a minute.
  extra = [{ type: 'time', minutes: 60 }];
  const lines = [t('«Te ves hermosa hoy.»', '"You look lovely today."'), t('*la miro como un tonto y le sonrío*', '*I look at her like a fool and smile*'), t('Camino hacia ella y busco su mirada', 'I walk to her and hold her gaze'), t('«Después de tantas horas, por fin.»', '"After so many hours, at last."')];
  for (const p of [null, 'talk:' + NELL]) { pick = p; for (const x of lines) { const r = await play(s, x); ok(r.response.delta.minutes >= 1 && r.response.delta.minutes <= 2, `${lang} ${r.response.delta.minutes} min: ${x}`); } } pick = null;
  let day = s; for (let i = 0; i < 40; i++) day = (await play(day, lines[i % 4] + ' ' + i)).state;
  ok(day.time.elapsedMinutes - s.time.elapsedMinutes <= 80, lang + ' forty lines are about an hour, not a day: ' + (day.time.elapsedMinutes - s.time.elapsedMinutes));
  ok((await play(s, t('*caminamos por el puerto*', '*we walk along the harbor*'))).response.delta.minutes <= 20, lang + ' a walk may take a little longer');
  ok((await play(s, t('*bailamos una hora*', '*we dance for an hour*'))).response.delta.minutes === 60, lang + ' and an hour said is an hour');
  ok((await play(s, tap('wait'))).response.delta.minutes === 60, lang + ' waiting still waits');
  const shop = await play(s, tap('shop:clothing')), bought = await play(shop.state, tap('buy:goods:boots-harbor')), move = E.affordances(s).find(a => a.id.startsWith('move:') && a.available), moved = await play(s, tap(move.id));
  ok(shop.response.delta.minutes === 5 && bought.response.delta.minutes === 5 && moved.response.delta.minutes === 15, `${lang} a door, a purchase and a walk across town: ${[shop, bought, moved].map(r => r.response.delta.minutes)}`);
  extra = [];
  // The suggestion box.
  let r = await play(s, suggest(t('Vamos a la zapatería', "Let's go to the shoe shop"))); ok(where(r.state) === 'shop' && r.response.action.kind !== 'direction', lang + ' written as a suggestion, they arrive');
  r = await play(shop.state, suggest(t('Compramos unas botas', 'We buy harbor boots'))); ok(r.state.purse.bits < shop.state.purse.bits || r.response.narration.length > 0 && r.response.action.kind !== 'direction', lang + ' and buying is buying');
  const hall = (await play(s, suggest(t('Entramos a la posada', 'We enter the inn')))).state; ok(where(hall) === 'hall', lang + ' into the inn');
  r = await play(hall, suggest(t('Salimos de la posada', 'We leave the inn'))); ok(where(r.state) === 'street', lang + ' and out');
  r = await play(s, suggest(t('Nos sentamos en el muelle a mirar los barcos', 'We sit on the pier to watch the ships'))); ok(r.response.action.kind === 'free' && seen.input.inCharacter && !seen.resolution.direction, lang + ' anything else they do is played as done');
  for (const x of [t('Introduce una pista que encaje con la escena', 'Introduce a lead that fits the scene'), t('Quiero más misterio', 'I want more mystery'), t('Que empiece a llover', 'Make it rain')]) { r = await play(s, suggest(x)); ok(r.response.action.kind === 'direction' && r.state.purse.bits === 900 && where(r.state) === 'street' && r.response.delta.minutes === 1, lang + ' a wish for the story stays one: ' + x); }
}
for (const x of ['Vamos a la zapatería', 'le pago a Didi 3 Mareas', 'Quiero dormir', 'Nell y yo subimos al cuarto', 'Esperamos hasta la noche', 'Le digo a Nell que la quiero', "Let's buy boots", 'I want to rent a room']) ok(statesAct(x), 'an act: ' + x);
for (const x of ['Lleva esta escena a un punto en el que pueda tomar una decisión significativa, sin actuar por mí.', 'Bring this scene to a meaningful decision point without acting for me.', 'Quiero que aparezca un ladrón', 'Queremos acción', 'Estamos aburridos', 'No quiero pelear', 'We need more danger', 'I feel bored', 'Nell debería estar celosa', '¿Vamos a la playa?']) ok(!statesAct(x), 'a wish: ' + x);
for (const x of ['como un tonto', 'camino hacia la barra', 'busco su mirada', 'la beso hasta que sonríe', 'leo su rostro']) ok(!takesTime(x), 'no time to speak of: ' + x);
console.log(counter.count + ' pace assertions passed');
