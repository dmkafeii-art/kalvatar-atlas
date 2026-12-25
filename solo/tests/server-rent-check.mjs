// "No me cobró los meses de renta que le dije" (owner, 25 December): paying somebody's rent with the figures the story
// gave. EN and ES. The DM is simulated.
import assert from 'node:assert/strict';
import { engine, CHARACTER } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';

const E = engine();
let checks = 0, seen = null;
const ok = (v, m) => { checks++; assert.ok(v, m); }, eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); };
const dm = narration => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration, speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } });
const run = (s, text, narration = 'The gulls wheel over the wet planks and the morning goes on.', extra = {}) => { seen = null; return E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm(narration), dice: diceRoller([10]), ...extra }); };
const make = (language, bits = 7123) => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs['local:nell']; s.purse.bits = bits; delete s.purse.coins; s.location = { placeId: n.placeId, siteId: n.siteId }; n.met = true; n.status = 'companion'; s.party.companions.push(n.id); return s; };
const T = {
  es: { go: 'Vamos donde el arrendador', told: ['El arrendador abre su libro. «Deben tres meses: 180 Olas en total. La renta es de 60 Olas al mes», dice el arrendador.', 'El arrendador abre su libro. «Deben tres meses de renta», dice el arrendador. «Son sesenta Olas al mes.»', '«La renta son sesenta Olas mensuales», dice el arrendador. «Y la deuda es de ciento ochenta Olas.»'],
    both: ['Pago la deuda y dos meses más', 'Le pago la renta atrasada y dos meses adicionales', 'Te pago todo lo que deben y dos meses por adelantado', '(ya le dije que pago la deuda y dos meses más, cóbrame)', 'DM: pago la deuda y dos meses adicionales'], debt: ['Pago los tres meses que deben', 'Pago la renta de Nell y Merit', 'Saldo la deuda de Nell'], two: 'Pago dos meses de renta por adelantado', own: 'Le pago al arrendador 300 Olas por la renta',
    no: ['¿Cuánto es la renta?', 'No pago la renta', 'Mañana pago la renta', 'Si pago la renta, ¿se quedan?', 'Hablo con Nell de la renta', 'Pago la deuda cuando vuelva'], nudge: '(no me cobró los meses de renta que le dije)', noted: 'No, todavía no te han cobrado la renta. Conservas 7.123 bits en efectivo y 60.000 bits en el banco. El pago de la deuda y los dos meses adicionales sigue pendiente.', vague: 'El arrendador cierra el libro sin decir nada.', named: '«Son sesenta Olas al mes. Trescientas Olas en total», dice el arrendador.', yes: 'Le pago' },
  en: { go: 'We go to see the landlord', told: ['The landlord opens his ledger. “They owe three months: 180 Bits in total. Rent is 60 Bits a month,” says the landlord.', 'The landlord opens his ledger. “They are three months behind,” says the landlord. “It is sixty Bits a month.”', '“Rent is sixty Bits a month,” says the landlord. “And the debt is one hundred and eighty Bits.”'],
    both: ['I pay the debt and two more months', "I'll cover the back rent and two months ahead", 'I pay everything they owe and two extra months', '(I told him I pay the debt and two more months, charge me)', 'GM: I pay the debt and two additional months'], debt: ['I pay what they owe in rent', "I pay Nell's rent", 'I settle the debt of Nell'], two: 'I pay two months of rent in advance', own: 'I pay the landlord 300 Bits for the rent',
    no: ['How much is the rent?', "I don't pay the rent", 'Tomorrow I pay the rent', 'If I pay the rent, can they stay?', 'I talk to Nell about the rent', 'I pay the debt when I return'], nudge: '(he did not charge me the months of rent I told him)', noted: 'No, the rent has not been charged. You keep 7,123 Bits in your purse. Payment of the debt and two additional months is still pending.', vague: 'The landlord closes the ledger without a word.', named: '“Sixty Bits a month. Three hundred Bits in total,” says the landlord.', yes: 'I pay him' },
};
for (const lang of ['es', 'en']) {
  const t = T[lang], s = make(lang);
  for (const told of t.told) {
    const a = (await run(s, t.go, told)).state, pay = async line => (await run(a, line)).state;
    for (const line of t.both) { const n = await pay(line); eq(n.purse.bits, 7123 - 300, lang + ' debt and two months: ' + line + ' / ' + told); eq(n.party.companions, ['local:nell'], 'the landlord does not join'); }
    for (const line of t.debt) eq((await pay(line)).purse.bits, 7123 - 180, lang + ' the debt: ' + line + ' / ' + told);
    eq((await pay(t.two)).purse.bits, 7123 - 120, lang + ' two months'); eq((await pay(t.own)).purse.bits, 7123 - 300, lang + ' own figure');
    for (const line of t.no) eq((await pay(line)).purse.bits, 7123, lang + ' not paid: ' + line);
    const done = await pay(t.both[0]); for (const line of [t.both[0], t.debt[1], t.nudge]) eq((await run(done, line)).state.purse.bits, 6823, lang + ' never twice: ' + line);
    ok(/300|3 Anc/.test(done.history.outcomes.at(-1).text[lang]), 'the DM knows it is settled');
  }
  // Said long ago: the journal has the figures and what the player offered.
  const far = structuredClone(s); far.history.turns = 20; far.history.replies = []; far.history.lastExchange = null;
  const rows = [{ turn: 10, text: t.go, narration: t.told[0], end: null }, { turn: 11, text: t.both[0], narration: '…', end: null }, { turn: 19, text: '¿?', narration: t.noted, end: null }], recallPerson = async w => rows.filter(x => (x.text + x.narration).toLowerCase().includes(w));
  eq((await run(far, t.nudge, undefined, { recallPerson })).state.purse.bits, 6823, lang + ' the note charges what was said');
  rows.splice(1, 1); eq((await run(far, t.nudge, undefined, { recallPerson })).state.purse.bits, 6823, lang + ' or what the DM noted');
  eq((await run(far, t.both[0], undefined, { recallPerson })).state.purse.bits, 6823, lang + ' or said again');
  // No figure yet: it is asked for, and "I pay" settles it.
  const mute = (await run(s, t.go, t.vague)).state, ask = await run(mute, t.both[0], t.named); eq(ask.state.purse.bits, 7123, lang + ' nothing charged blind'); ok(/figure|cifra/.test(JSON.stringify(seen.resolution)), 'the DM is told to name it');
  eq((await run(ask.state, t.yes)).state.purse.bits, 6823, lang + ' then paid');
  const poor = (await run(make(lang, 50), t.go, t.told[0])).state; const p = await run(poor, t.both[0]); eq(p.state.purse.bits, 50, lang + ' not enough coins');
  // Whose house it is.
  const house = (await run(s, lang === 'es' ? 'Nell, vamos a tu casa' : "Nell, let's go to your house")).state; eq(house.history.storyPlace?.name[lang], lang === 'es' ? 'Casa de Nell' : "Nell's house");
}
console.log('server-rent-check: ' + checks + ' assertions passed');
