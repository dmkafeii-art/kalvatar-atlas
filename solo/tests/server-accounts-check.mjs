// The accounts in the journal: credit by house, work paid and until when, and the last movements. Synthetic people.
import { E, party } from './truth-soak.mjs';
import { makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { readWagePaid, readWork } from '../server/lib/accounts.mjs';
const counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en; let seen = null, calls = 0;
const dm = { id: 's', live: false, async interpret() { calls++; return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { calls++; seen = c; return { proposal: { narration: 'The evening goes on.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = async (s, t) => { calls = 0; const x = await E.playTurn({ state: structuredClone(s), action: { type: 'free', text: t }, narrator: dm, dice: diceRoller([10, 10]) }); x.state = validateState(JSON.parse(JSON.stringify(x.state)), E.world); return x; };
for (const [t, days, bits] of [['hoy le pagué a Dessa y a Marlow un mes de trabajo', 36, null], ['les pagué dos meses de sueldo, 1 Ancla cada uno', 72, 100], ['I paid Dessa one month of work', 36, null], ['ya le pagué el sueldo a Dessa', null, null]]) { const r = readWagePaid(t); ok(r && r.days === days && r.bits === bits, t + ' ' + JSON.stringify(r)); }
for (const t of ['ya pagué un mes de renta', 'voy a pagarle un mes de trabajo a Dessa', 'le pagué la cena a Marlow', '¿le pagué un mes de trabajo?', 'no le pagué el sueldo', 'tengo trabajo']) ok(!readWagePaid(t), 'not a wage paid: ' + t);
ok(!readWork('dos meses por adelantado') && !readWork('10 Olas de propina') && !readWork('un mes de alquiler'), 'nor these');
for (const lang of ['en', 'es']) {
  const s = await party(lang); s.purse.bits = 5000; delete s.purse.coins; const find = n => Object.values(s.npcs).find(x => x.name.en.startsWith(n)), D = find('Dessa'), M = find('Marlow'), of = (x, n) => E.playerView(x).accounts.wages.find(w => w.npc === n.id);
  ok(E.playerView(s).accounts.wages.length === 0 && E.playerView(s).accounts.log.length === 0, lang + ' an old save opens empty');
  // Paid in the story, for a month: charged once, on record until its day.
  const one = await play(s, L(lang, '*I pay Dessa 100 Bits for one month of work*', '*le pago a Dessa 100 Olas por un mes de trabajo*')); ok(one.state.purse.bits === 4900 && of(one.state, D)?.daysLeft === 36 && of(one.state, D).bits === 100, lang + ' one: ' + one.response.narration + JSON.stringify(E.playerView(one.state).accounts));
  ok(/until day|hasta el día/.test(one.response.narration), lang + ' it says so');
  const more = await play(one.state, L(lang, '*I pay Dessa 100 Bits for another month of work*', '*le pago a Dessa 100 Olas por otro mes de trabajo*')); ok(of(more.state, D)?.daysLeft === 72, lang + ' the next month follows: ' + of(more.state, D)?.daysLeft);
  for (const t of [L(lang, '*I pay 100 Bits to Dessa and 100 Bits to Marlow for a month of work*', '*le pago 100 Olas a Dessa y 100 Olas a Marlow por un mes de trabajo*'), L(lang, 'I pay Dessa and Marlow 1 Anchor each for a month of work', 'les pago 1 Ancla a cada una, a Dessa y a Marlow, por un mes de trabajo'), L(lang, 'I give Dessa and Marlow their wages for the month, 1 Anchor each', 'les doy a Dessa y a Marlow el sueldo del mes, 1 Ancla a cada uno')]) { const both = await play(s, t); ok(both.state.purse.bits === 4800 && of(both.state, D)?.daysLeft === 36 && of(both.state, M)?.daysLeft === 36 && of(both.state, M).bits === 100, lang + ' both: ' + t + ' ' + both.state.purse.bits + ' ' + both.response.narration); }
  const dim = await play(s, L(lang, 'I pay Dessa and Marlow 1 Anchor for a month of work', 'les pago 1 Ancla a Dessa y a Marlow por un mes de trabajo')); ok(dim.state.purse.bits === 5000 && !dim.state.accounts?.wages.length, lang + ' unclear, nothing moves: ' + dim.response.narration);
  for (const t of [L(lang, '"I will pay you 1 Anchor for a month of work, Dessa."', '"Dessa, te voy a pagar 1 Ancla por un mes de trabajo."'), L(lang, 'Tomorrow I pay Dessa 1 Anchor for a month of work', 'mañana le pago a Dessa 1 Ancla por un mes de trabajo')]) { const r = await play(s, t); ok(r.state.purse.bits === 5000 && !r.state.accounts?.wages.length, lang + ' not yet: ' + t); }
  // As it happened: the coins were given as coins, and the player says afterwards what they were for.
  const plain = await play(s, L(lang, '*I give Dessa 100 Bits*', '*le doy 100 Olas a Dessa*')); ok(plain.state.purse.bits === 4900 && !plain.state.accounts?.wages.length && plain.state.accounts?.log[0].kind === 'paid', lang + ' only coins');
  const note = L(lang, '(today I paid Dessa and Marlow one month of work)', '(hoy le pagué a Dessa y a Marlow un mes de trabajo)'), said = await play(plain.state, note);
  ok(calls === 0 && said.state.purse.bits === 4900 && said.state.time.elapsedMinutes === plain.state.time.elapsedMinutes && of(said.state, D)?.bits === 100 && of(said.state, M)?.bits === null && of(said.state, M).daysLeft === 36, lang + ' on record, free: ' + said.response.narration);
  ok(of((await play(said.state, note)).state, D).daysLeft === 36, lang + ' said twice, still one month');
  await play(said.state, L(lang, '"Good evening."', '"Buenas noches."')); ok(seen.wages?.paid.length === 2 && seen.wages.paid[0].daysLeft === 36, lang + ' the GM knows');
  const late = structuredClone(said.state); late.time.elapsedMinutes += 40 * 1440; ok(of(late, D).daysLeft < 0, lang + ' and when it is over');
  for (const hurt of [a => { a.wages[0].bits = 0; }, a => { a.extra = 1; }, a => { a.log[0].kind = 'gold'; }]) { const bad = structuredClone(said.state); hurt(bad.accounts); let threw = false; try { validateState(bad, E.world); } catch { threw = true; } ok(threw, lang + ' refused'); }
}
console.log(counter.count + ' accounts assertions passed');
