// The Working Account by the Atlas's own rules (entry `working-account`), with its worked example. Invented saves.
import { makeService, signIn, client, rid, engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt, clockAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { runShareOuts, result, shareOuts, nextShareOut, today, BOOKS, AGENTS } from '../server/lib/working-account.mjs';
import { coinMoney } from '../server/lib/banking.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, W = E.world, X = { limits: { bits: 1e9 }, money: coinMoney };
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { dm.seen = c; return { proposal: { narration: 'The gulls circle.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const make = (date = '2026-03-02T15:00:00Z', lang = 'en') => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date(date)) }); s.location.siteId = 'banking-quarter'; s.purse.bits = 5000; delete s.purse.coins; s.history.turns = 1; s.reckonersAccount = { institution: 'reckoners-hall', balanceBits: 60000, openedTurn: 1, lastTurn: 1 }; return s; };
const act = async (s, choiceId) => { const r = await E.playTurn({ state: structuredClone(s), action: { type: 'choice', choiceId }, narrator: dm, dice: diceRoller([10, 10]) }); return validateState(JSON.parse(JSON.stringify(r.state)), W); };
const no = async (s, id, code) => { let c = null; try { await act(s, id); } catch (e) { c = e.code; } ok(c === code, id + ' → ' + c + ', not ' + code); };
const put = o => BOOKS.map(b => o[b.id] || 0).join('.');
// The table, and each agent's gift.
ok(result('harbor', 4, 4).pct === 8 && result('paper', 1, 1).pct === -4 && result('bold', 6, 6).pct === 80 && result('stone', 2, 2).pct === 0, 'the table');
ok(result('harbor', 1, 1, { id: 'tarn' }).pct === 1 && result('silk', 1, 1, { id: 'tarn' }).pct === -15, 'Captain Tarn, in her own book only');
ok(result('hunters', 1, 1, { id: 'tassel' }).pct === -20 && result('bold', 1, 1, { id: 'bright' }).pct === -100 && result('bold', 5, 5, { id: 'bright' }).pct === 70 && result('bold', 5, 6, { id: 'bright' }).pct === 35, 'Tassel and Bright');
ok(result('cup', 3, 3, { id: 'dell' }).pct === 3 && result('herd', 3, 3, { id: 'blot', book: 'herd' }).pct === 4 && result('paper', 6, 6, { id: 'grey' }).pct === 8, 'plus one');
ok(BOOKS.length === 10 && AGENTS.length === 11, 'ten books, eleven agents');
// Every Share-out is the last Coinsday of Idel or Okram, two a year, for ten years.
const outs = shareOuts(-1, 3649); ok(outs.length === 20, 'two a year');
for (const o of outs) { const ord = o.day % 365 + 1, month = Math.floor((ord - 1) / 36); ok(o.day % 10 === 8 && [5, 9].includes(month) && Math.floor((o.day + 10) % 365 / 36) !== month, 'last Coinsday, day ' + o.day); }
for (const lang of ['en', 'es']) {
  const s = make(undefined, lang);
  await no(s, 'bank:investment:fund:savings:' + put({ harbor: 249 }), 'bank_invest_minimum'); await no(s, 'bank:investment:fund:savings:' + put({ harbor: 249, silk: 1 }), 'bank_invest_book');
  await no(s, 'bank:investment:fund:savings:' + put({ harbor: 700 }), 'bank_insufficient_funds'); await no(s, 'bank:investment:fund:purse:' + put({ harbor: 250 }), 'bank_insufficient_funds'); await no(s, 'bank:investment:fund:savings:1.2', 'bank_invalid_amount'); await no(s, 'bank:investment:agent:tarn', 'bank_invest_none');
  await no({ ...s, location: { ...s.location, siteId: 'market' } }, 'bank:investment:fund:savings:' + put({ harbor: 250 }), 'bank_unavailable');
  let a = await act(s, 'bank:investment:fund:savings:' + put({ harbor: 250 })); ok(a.reckonersAccount.balanceBits === 35000 && a.reckonersInvestmentAccount.books.harbor === 25000 && a.purse.bits === 5000 && a.time.elapsedMinutes === s.time.elapsedMinutes, lang + ' opened from the savings');
  a = await act(a, 'bank:investment:agent:tarn'); await no(a, 'bank:investment:agent:blot', 'bank_invalid_amount'); await no(a, 'bank:investment:agent:blot:bold', 'bank_invalid_amount');
  // The worked example: 250 Anchors, Harbor, Captain Tarn, an 8: +20, the Hall 2, the captain 5, 13 richer.
  const days = nextShareOut(a).day - today(a), b = structuredClone(a); b.time.elapsedMinutes += days * 1440 + 239; ok(runShareOuts(structuredClone(b), 5, [4, 4, 2], X) === null, lang + ' not before the noon bell');
  b.time.elapsedMinutes += 1; b.history.turns = 5; const text = runShareOuts(b, 5, [4, 4, 2], X), l = b.reckonersInvestmentAccount.last;
  ok(l.net === 1300 && l.hall === 200 && l.fee === 500 && b.reckonersAccount.balanceBits === 36300 && b.reckonersInvestmentAccount.books.harbor === 25000, lang + ' the Atlas’s own example');
  ok(/Duchess/.test(text.en) && /Duquesa/.test(text.es) && l.letter === 2, lang + ' and the letter'); validateState(b, W);
  ok(clockAt(b.time.epoch, b.time.elapsedMinutes).cycle === 8 && runShareOuts(b, 6, [4, 4, 2], X) === null, lang + ' on a Coinsday, once');
  const back = structuredClone(b); back.time.elapsedMinutes -= 600; back.time.elapsedMinutes += 700; ok(runShareOuts(back, 7, [4, 4, 2], X) === null, lang + ' nor again after a corrected clock');
  ok(E.playerView(b).banking.investment.shareOutDay, lang + ' free today'); const free = await act(b, 'bank:investment:call:next:' + put({ harbor: 100 })); ok(free.reckonersAccount.balanceBits === 46300 && free.reckonersInvestmentAccount.books.harbor === 15000, lang + ' taken out free');
  // In a hurry: one in ten, and a Cycle.
  const hurry = await act(a, 'bank:investment:call:now:' + put({ harbor: 100 })); ok(hurry.reckonersInvestmentAccount.pending[0].bits === 9000 && hurry.reckonersAccount.balanceBits === 35000, lang + ' in a hurry');
  hurry.time.elapsedMinutes += 14399; ok(runShareOuts(hurry, 3, [], X) === null, 'not yet'); hurry.time.elapsedMinutes += 1; ok(runShareOuts(hurry, 3, [], X) && hurry.reckonersAccount.balanceBits === 44000 && !hurry.reckonersInvestmentAccount.pending, lang + ' a Cycle later');
  // An order for the Share-out; and an account left under 250 goes back to sleep at the one after.
  let c = await act(a, 'bank:investment:call:next:' + put({ harbor: 60 })); await no(c, 'bank:investment:call:next:' + put({ harbor: 200 }), 'bank_insufficient_funds');
  c.time.elapsedMinutes += days * 1440 + 240; runShareOuts(c, 2, [1, 1, 1], X); ok(c.reckonersInvestmentAccount.short && c.reckonersInvestmentAccount.books.harbor === 19000, lang + ' under 250, with a warning'); c.history.turns = 9; validateState(c, W);
  c.time.elapsedMinutes += 200 * 1440; const all = c.reckonersAccount.balanceBits; runShareOuts(c, 9, [3, 4, 1], X); ok(!c.reckonersInvestmentAccount && c.reckonersAccount.balanceBits > all + 19000, lang + ' back to sleep');
  // Losses are the book's; fees without savings come from the books, never below nothing.
  const poor = structuredClone(a); poor.reckonersAccount.balanceBits = 0; poor.reckonersInvestmentAccount.books = { bold: 25000 }; poor.reckonersInvestmentAccount.agent = { id: 'bright' }; poor.time.elapsedMinutes += days * 1440 + 240; runShareOuts(poor, 2, [1, 1, 1], X); ok(!poor.reckonersInvestmentAccount && poor.reckonersAccount.balanceBits === 0, lang + ' a bold ruin is a ruin');
  // Told in the turn it falls due.
  const eve = structuredClone(a); eve.time.elapsedMinutes += days * 1440 + 239; const told = await E.playTurn({ state: eve, action: { type: 'free', text: lang === 'es' ? '*miro el mar un rato*' : '*I watch the sea for a while*' }, narrator: dm, dice: diceRoller([10, 10]), fate: [4, 4, 2] }); ok(/Share-out of|El Reparto de/.test(told.response.narration) && told.state.history.outcomes.some(o => /Idel|Okram/.test(o.text.en)), lang + ' the player hears of it: ' + told.response.narration.slice(0, 90));
  await E.playTurn({ state: told.state, action: { type: 'free', text: '*I sit*' }, narrator: dm, dice: diceRoller([10]) }); ok(dm.seen.reckonersInvestment.letterJustArrived, lang + ' and the GM of the letter');
}
{ const { db, service } = makeService({ narrator: dm }), A = client(service, signIn(db, { email: 'gallery@example.test' }).cookie), made = await A.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' }); ok(made.body.view.banking.investment.books.length === 10 && !made.body.view.banking.investment.registered, 'through the service'); }
console.log(counter.count + ' working account assertions passed');
