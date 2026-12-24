// Going up to one's own room, however it is told, and with whom; what is only said, asked, refused or planned moves
// nobody; a hired guide told "in an hour" comes back in an hour; the DM never recites the reservation. Invented people.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { goesUp, spokenExit } from '../server/lib/exits.mjs';
import { returnAt } from '../server/lib/off-duty.mjs';
import { stripSystemTalk } from '../server/lib/continuity.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', DIDI = 'local:didi';
let line = 'x';
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; }, async narrate() { return { proposal: { speaker: null, narration: line, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const calm = 'The evening goes on around you, unhurried, and somebody laughs at the far table.';
const run = async (s, a, told = calm) => { line = told; return E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : { type: 'choice', choiceId: a.id }, narrator, dice: diceRoller([10]) }); };
const hall = async lang => { let s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }); const n = s.npcs[NELL]; s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 500; n.met = true; n.status = 'companion'; s.party.companions.push(NELL);
  for (const id of ['shop:inn', 'lodging:rent', 'lodging:leave']) s = (await run(s, { id })).state;
  s.npcs[DIDI] = { ...structuredClone(s.npcs[NELL]), id: DIDI, name: { en: 'Didi', es: 'Didi' }, service: { kind: 'guide', since: 1, bits: 50, paid: true } }; delete s.npcs[DIDI].bond; s.party.companions.push(DIDI); s.history.focus = NELL; return s; };

const GO = {
  es: ['*subo al cuarto con Nell*', 'Didi, nos vemos en una hora. Nell y yo subimos al cuarto', '«Didi, nos vemos en una hora» *tomo a Nell de la mano y vamos a la habitación*', 'Le digo a Didi que nos vemos en una hora y me llevo a Nell al cuarto', '*Me despido de Didi y subo las escaleras con Nell*', '«Volvemos en una hora, Didi. Vamos al cuarto, Nell»', '*jalo a Nell de la mano hacia el cuarto*', 'nos vamos a subir al cuarto un rato, volvemos en una hora', 'Didi en una hora partimos, primero voy a llevar a Nell al cuarto', '*corremos escaleras arriba*', 'volvamos al cuarto', 'quiero volver al cuarto con Nell por una hora'],
  en: ['*I go up to the room with Nell*', 'Didi, see you in an hour. Nell and I are going to our room', '"Let\'s go to the room, Nell"', '*I take Nell by the hand and lead her upstairs*', 'I want to take Nell back to the room for an hour', '*we run up the stairs*'],
};
const STAY = {
  es: ['Hablo del cuarto con Nell', 'No quiero subir al cuarto', '¿Quién limpia el cuarto?', 'Mañana volvemos al cuarto', 'La llave del cuarto está en la mesa', 'Le cuento que el cuarto tiene buena vista', 'Si llueve subimos al cuarto', 'Entro a la cocina a buscar pan', 'Didi va a su cuarto', 'Recuerdo cuando subimos al cuarto'],
  en: ['I talk about the room with Nell', "I don't want to go to the room", 'Who cleans the room?', 'Tomorrow we go back to the room', 'The key to the room is on the table', 'If it rains we go upstairs', 'Didi goes to his room'],
};
for (const lang of ['es', 'en']) {
  const s = await hall(lang);
  for (const x of GO[lang]) { const r = (await run(s, x)).state; ok(r.lodging.inside && r.lodging.guestId === NELL && r.purse.bits === s.purse.bits, lang + ' up, with Nell, at no charge: ' + x); }
  for (const x of STAY[lang]) ok(!(await run(s, x)).state.lodging.inside, lang + ' stays: ' + x);
  const alone = (await run(s, lang === 'es' ? 'Subo solo al cuarto' : 'I go up to my room alone')).state; ok(alone.lodging.inside && !alone.lodging.guestId, lang + ' alone means alone');
  // Asked first, then agreed.
  const asked = (await run(s, lang === 'es' ? '«¿Vamos arriba?»' : '"Shall we go upstairs?"', lang === 'es' ? 'Nell deja la copa a medio beber y se inclina hacia ti. «¿Subimos al cuarto?», dice Nell.' : 'Nell leaves her cup half full and leans in. "Shall we go up to the room?" Nell asks.')).state;
  ok(!asked.lodging.inside, lang + ' a question is still a question'); const yes = (await run(asked, lang === 'es' ? 'Sí, vamos.' : 'Yes, let\'s go.')).state; ok(yes.lodging.inside && yes.lodging.guestId === NELL, lang + ' and yes is yes');
  // The DM does not read out the reservation.
  const told = (await run(s, lang === 'es' ? 'Miro el fuego.' : 'I watch the fire.', lang === 'es' ? 'Didi te dedica una sonrisa divertida y levanta la mano para despedirse. Tu habitación sigue pagada y disponible. Aún falta completar el regreso al cuarto.' : 'Didi gives you an amused smile and lifts a hand in farewell. Your room is still paid and available. You have yet to complete the return.')).response.narration;
  ok(/Didi/.test(told) && !/disponible|completar|available|complete/.test(told), lang + ' the scene without the bookkeeping: ' + told);
}
ok(goesUp('*tomo su mano y subimos juntos a la habitación*') && spokenExit('volvemos al salón') === 'room', 'older wordings still work, and back down');
ok(returnAt('nos vemos en una hora', 600) === 660 && returnAt('see you in two hours', 600) === 720 && returnAt('en media hora', 600) === 630 && returnAt('hasta mañana', 600) > 780, 'an hour is an hour');
ok(!stripSystemTalk('La habitación sigue en silencio. Falta poco para el alba.').removed, 'ordinary prose is left alone');
console.log(counter.count + ' upstairs assertions passed');
