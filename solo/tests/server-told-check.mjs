// What the story told and the engine did not know: a breakfast priced in talk, a room let by word of mouth, a stranger
// nobody named (owner playtest, 25 December). EN and ES. The DM is simulated.
import assert from 'node:assert/strict';
import { requestSignature } from '../server/lib/request-stall.mjs';
assert.ok(requestSignature('Le pago.'));
assert.equal(requestSignature('Le pago.'),requestSignature('Pago'));
assert.equal(requestSignature('No pago.'),null);
import { engine, CHARACTER } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';

const E = engine();
let checks = 0, seen = null;
const ok = (v, m) => { checks++; assert.ok(v, m); }, eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); };
const dm = narration => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration, speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } });
const run = (s, text, narration = 'The gulls wheel over the wet planks and the morning goes on.', extra = {}) => E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm(narration), dice: diceRoller([10]), ...extra });
const make = language => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs['local:nell']; s.purse.bits = 72; s.location = { placeId: n.placeId, siteId: n.siteId }; n.met = true; n.status = 'companion'; s.party.companions.push(n.id); return s; };
const T = {
  en: { ask: 'I ask what there is to eat', told: '“Bread and smoked herring, three Bits for the two of you,” says Nessa Vale, setting out two plates.',
    pay: ['I pay Nessa three Bits for the bread and smoked herring.', '*I pay the three bits*', 'I pay Nessa', 'I pay her for breakfast', '(I want to pay Nessa 3 bits for the breakfast)', 'GM: I pay Nessa the three bits for the herring'],
    not: ['How much is the breakfast?', "I don't pay for the breakfast", 'Maybe I pay for breakfast later', 'I eat slowly and look at the sea', 'I pay two Bits for the breakfast'], again: 'I pay Nessa three Bits for the bread and smoked herring.',
    room: 'I ask Lilibeth if she has a room', roomTold: '“A room upstairs is ten Bits a night,” says Lilibeth, wiping the counter.',
    rent: ['I pay Lilibeth ten Bits for the room', 'I pay for the room', 'I pay the ten bits', 'Lilibeth, we take the room', '(I pay Lilibeth the 10 bits for the room)'], notRent: ['How much is the room?', 'If we take the room, can Nell stay?', 'I pay six Bits for the room', 'I look at the room'],
    coins: 'I give Lilibeth ten Bits', go: "I go to my room at Lilibeth's", claim: "GM: I already paid for my room at Lilibeth's",
    man: 'A man in a grey coat comes straight towards you. “He is after my sister Merit,” whispers Nell.', call: ['I step forward and talk to the man', 'I stand in front of him: “What do you want with her?”', 'GM: you skipped the part with the man'], idle: ['I talk to the captain', 'I look at the sea with Nell'], label: 'Man', word: 'man', reveal: 'The man stops. “My name is Corvin,” he says.', next: 'I ask the man for his name' },
  es: { ask: 'Pregunto qué hay de comer', told: '«Pan y arenque ahumado, tres Olas por los dos», dice Nessa Vale, y pone dos platos en la mesa.',
    pay: ['Le pago a Nessa tres Olas por el pan y el arenque ahumado.', '*Pago las tres olas*', 'Le pago a Nessa', 'Pago el desayuno', '(quiero pagarle a Nessa las 3 olas del desayuno)', 'DM: le pago a Nessa las tres olas del arenque'],
    not: ['¿Cuánto cuesta el desayuno?', 'No pago el desayuno', 'Tal vez pago el desayuno luego', 'Como despacio y miro el mar', 'Pago dos Olas por el desayuno'], again: 'Le pago a Nessa tres Olas por el pan y el arenque ahumado.',
    room: 'Le pregunto a Lilibeth si tiene un cuarto', roomTold: '«Un cuarto arriba son diez Olas la noche», dice Lilibeth, y limpia el mostrador.',
    rent: ['Le pago a Lilibeth diez Olas por el cuarto', 'Pago el cuarto', 'Pago las diez olas', 'Lilibeth, tomamos el cuarto', '(le pago a Lilibeth las 10 olas del cuarto)'], notRent: ['¿Cuánto cuesta el cuarto?', 'Si tomamos el cuarto, Nell se queda', 'Pago seis Olas por el cuarto', 'Miro el cuarto'],
    coins: 'Le doy diez Olas a Lilibeth', go: 'Voy a mi cuarto en casa de Lilibeth', claim: 'DM: ya pagué mi cuarto donde Lilibeth',
    man: 'Un hombre de abrigo gris viene derecho hacia ustedes. «Es un pretendiente de mi hermana Merit», susurra Nell.', call: ['Me adelanto y hablo con el hombre', 'Me pongo frente a él: «¿Qué quieres con ella?»', 'DM: te saltaste la parte del hombre'], idle: ['Hablo con el capitán', 'Miro el mar con Nell'], label: 'Hombre', word: 'hombre', reveal: 'El hombre se detiene. «Me llamo Corvin», dice.', next: 'Le pregunto al hombre su nombre' },
};
for (const lang of ['en', 'es']) {
  {
    const start = make(lang), goal = lang === 'es' ? 'Busco a Relvin' : 'I look for Relvin';
    const before = (await run(start, goal)).state;
    const note = lang === 'es' ? 'Estoy frustrado.' : 'I am frustrated.';
    const after = (await run(before, '', undefined, {action:{type:'direction', text:note}})).state;
    ok(seen.resolution.signal?.includes('Private request for help') && seen.resolution.signal.includes('Relvin'), lang+' private hint keeps the goal');
    eq(after.location,before.location,lang+' asking for help does not leave');
    eq(after.purse.bits,before.purse.bits,lang+' asking for help does not pay');
    eq(after.party.companions,before.party.companions,lang+' asking for help does not dismiss');
  }
  const t = T[lang], s = make(lang);
  // Breakfast.
  const told = (await run(s, t.ask, t.told)).state;
  const nessa = Object.values(told.npcs).find(n => n.name.en === 'Nessa Vale');
  ok(nessa, lang + ' Nessa Vale is somebody'); eq(told.purse.bits, 72, 'being told a price costs nothing');
  for (const line of t.pay) { const r = await run(told, line); eq(r.state.purse.bits, 69, lang + ' pays: ' + line); ok(r.state.npcs[nessa.id].memory.some(m => /paid 3 Bits/.test(m.text)), 'she remembers'); }
  for (const line of t.not) eq((await run(told, line)).state.purse.bits, 72, lang + ' does not pay: ' + line);
  const paid = (await run(told, t.again)).state;
  eq((await run(paid, t.again)).state.purse.bits, 69, lang + ' never twice');
  eq((await run(paid, t.pay[1])).state.purse.bits, 69, lang + ' never twice, short');
  const poor = structuredClone(told); poor.purse.bits = 2; delete poor.purse.coins;
  eq((await run(poor, t.again)).state.purse.bits, 2, lang + ' no coins, no charge');
  // The room.
  const room = (await run(s, t.room, t.roomTold)).state;
  for (const line of t.rent) { const r = await run(room, line); eq(r.state.purse.bits, 62, lang + ' rents: ' + line); ok(r.state.lodging?.inside, lang + ' has the room: ' + line); }
  for (const line of t.notRent) { const r = await run(room, line); eq([r.state.purse.bits, r.state.lodging], [72, undefined], lang + ' does not rent: ' + line); }
  // Going to a room that was never paid says so and says how; then paying works.
  const none = await run(room, t.go); eq(none.state.purse.bits, 72); ok(!none.state.lodging && /24/.test(none.response.narration), lang + ' explains the room: ' + none.response.narration);
  eq((await run(none.state, t.rent[1])).state.purse.bits, 62, lang + ' then pays');
  // Coins handed over with nothing said: the room is honoured once, for free.
  const quiet = structuredClone(room), lil = Object.values(quiet.npcs).find(n => n.name.en === 'Lilibeth');
  lil.memory.push({ turn: quiet.history.turns, text: 'Received 10 Bits from the player.' }); quiet.purse.bits = 62; delete quiet.purse.coins;
  for (const line of [t.go, t.claim]) {
    const r = await run(quiet, line); eq(r.state.purse.bits, 62, lang + ' not charged again: ' + line); ok(r.state.lodging?.inside, lang + ' room honoured: ' + line);
    const late = structuredClone(r.state); delete late.lodging; ok(!(await run(late, t.go)).state.lodging, lang + ' only once');
  }
  // The stranger.
  const came = (await run(s, t.idle[1], t.man)).state;
  ok(!Object.values(came.npcs).some(n => n.unnamed), lang + ' a passer-by is not saved until spoken to');
  for (const line of t.call) {
    const r = await run(came, line, t.reveal.replace('Corvin', 'nobody')), n = Object.values(r.state.npcs).find(n => n.unnamed);
    ok([t.label, 'Pretendiente', 'Suitor'].includes(n?.name[lang]), lang + ' he is here: ' + line); ok(seen.npcs.some(x => x.id === n.id), lang + ' the DM sees him: ' + line);
    ok(JSON.stringify(seen.npcs.find(x => x.id === n.id)).includes(lang === 'es' ? 'abrigo gris' : 'grey coat'), lang + ' and knows how he came');
  }
  for (const line of t.idle) ok(!Object.values((await run(came, line)).state.npcs).some(n => n.unnamed), lang + ' nobody invented: ' + line);
  ok(!Object.values((await run(s, t.call[0])).state.npcs).some(n => n.unnamed), lang + ' the player alone does not conjure him');
  const met = (await run(came, t.call[0], lang === 'es' ? 'El hombre se detiene y los mira.' : 'The man stops and looks at you.')).state, named = (await run(met, t.next, t.reveal)).state;
  eq(Object.values(named.npcs).filter(n => n.id.startsWith('local:scene:')).map(n => n.name.en), ['Corvin'], lang + ' he keeps his place when he gives his name');
  // Told several turns ago: the journal still knows him.
  const old = structuredClone(came); old.history.replies = []; old.history.lastExchange = null;
  const rows = [{ turn: old.history.turns, kind: 'ooc', text: '', narration: t.man, end: null }];
  ok(Object.values((await run(old, t.call[0], undefined, { recallPerson: async w => w === t.word ? rows : [] })).state.npcs).some(n => n.unnamed), lang + ' found in the journal');
}
console.log('server-told-check: ' + checks + ' assertions passed');
