// Houses, workshops and hulls: the Atlas's prices and rents, Coinsday accounts, storms, sales. Invented saves.
import { makeService, signIn, client, rid, engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { KINDS, TRADES, earns, runHoldings, holdingsContext, HOLDING_LIMIT } from '../server/lib/holdings.mjs';
import { today } from '../server/lib/working-account.mjs';
import { coinMoney } from '../server/lib/banking.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, W = E.world, X = { limits: { bits: 1e9 }, money: coinMoney };
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { dm.seen = c; return { proposal: { narration: 'The gulls circle.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const make = (lang, site = 'commons-harbor') => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-03-02T15:00:00Z')) }); s.location.siteId = site; s.purse.bits = 60000; delete s.purse.coins; s.history.turns = 1; return s; };
const act = async (s, choiceId) => validateState(JSON.parse(JSON.stringify((await E.playTurn({ state: structuredClone(s), action: { type: 'choice', choiceId }, narrator: dm, dice: diceRoller([10, 10]) })).state)), W);
const no = async (s, id, code) => { let c = null; try { await act(s, id); } catch (e) { c = e.code; } ok(c === code, id + ' → ' + c + ', not ' + code); };
const kind = id => KINDS.find(k => k.id === id), pass = (s, days) => { s.time.elapsedMinutes += days * 1440; return s; };
const toCoinsday = s => { let n = 1; while (((today(s) + n) % 10 + 10) % 10 !== 8) n++; s.time.elapsedMinutes += n * 1440 + 240; return n; };
// The Atlas: a house costs about fifteen years of rent; a hull and a run workshop beat plain rent by a little, never wildly.
for (const k of KINDS.filter(k => k.type === 'house')) { const years = k.price / (k.month * 10); ok(years > 14.9 && years < 16.1, k.id + ' ' + years); }
ok(kind('sloop').month === 100 && kind('commons-cottage').price === 15000 && kind('commons-workshop').month === 200 && kind('storm-hull').price === kind('merchantman').price * 1.2, 'the Atlas’s figures');
const yearly = h => { let e = 0; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) e += earns(h, a + b) / 36; return e * 36.5 / kind(h.kind).price; };
for (const [h, lo, hi] of [[{ kind: 'commons-workshop', use: 'let' }, .06, .07], [{ kind: 'commons-workshop', use: 'run', trade: 'bakery' }, .07, .1], [{ kind: 'town-workshop', use: 'run', trade: 'bakery' }, .06, .12], [{ kind: 'sloop', use: 'let' }, .2, .25], [{ kind: 'coaster', use: 'let' }, .2, .25], [{ kind: 'storm-hull', use: 'let' }, .15, .25]]) ok(yearly(h) >= lo && yearly(h) <= hi, h.kind + ' ' + h.use + ' a year: ' + yearly(h).toFixed(3));
for (const lang of ['en', 'es']) {
  const s = make(lang);
  await no(s, 'holding:buy:old-quarter-house:purse', 'bank_insufficient_funds'); await no(s, 'holding:buy:commons-cottage:savings', 'bank_insufficient_funds'); await no(s, 'holding:buy:sloop:purse', 'holding_unavailable'); await no(s, 'holding:buy:town-workshop:purse', 'holding_unavailable'); await no(s, 'holding:buy:castle:purse', 'holding_invalid'); await no(s, 'holding:sell:h1', 'holding_invalid');
  let a = await act(s, 'holding:buy:commons-workshop:purse'); a = await act(a, 'holding:buy:commons-workshop:purse');
  ok(a.purse.bits === 0 && a.holdings.list.length === 2 && a.time.elapsedMinutes === s.time.elapsedMinutes, lang + ' sixty Orsals, two workshops');
  // Rent: by the month, collected on Coinsday at noon, once, into the savings.
  const b = structuredClone(a), n = toCoinsday(b); b.time.elapsedMinutes -= 1; ok(runHoldings(b, 5, [], X) === null, lang + ' not before noon'); b.time.elapsedMinutes += 1; b.history.turns = 5;
  const text = runHoldings(b, 5, [], X), first = Math.floor(200 * Math.min(10, n) / 36); ok(b.reckonersAccount.balanceBits === 2 * first && b.purse.bits === 0, lang + ' the days owned: ' + b.reckonersAccount.balanceBits); ok(/Coinsday/.test(text.en) && /Monedía/.test(text.es), 'told'); validateState(b, W);
  ok(runHoldings(b, 6, [], X) === null, lang + ' once'); const back = structuredClone(b); back.time.elapsedMinutes -= 3000; ok(runHoldings(back, 6, [], X) === null, lang + ' nor after a corrected clock');
  pass(b, 365); runHoldings(b, 5, [], X); const year = b.reckonersAccount.balanceBits - 2 * first; ok(year > 3900 && year < 4100, lang + ' a year of two rents, about 40 Anchors: ' + year);
  // A bakery with a journeyman; a home; back to letting; the sale.
  await no(a, 'holding:use:h1:run', 'holding_invalid'); await no(a, 'holding:use:h1:run:castle', 'holding_invalid'); await no(a, 'holding:use:h1:let', 'holding_invalid');
  let c = await act(a, 'holding:use:h1:run:bakery'); const d = structuredClone(c); d.holdings.list = [d.holdings.list[0]]; toCoinsday(d); pass(d, 10); d.history.turns = 9; const before = structuredClone(d); runHoldings(d, 9, [6, 6, 6, 6], X); runHoldings(before, 9, [1, 1, 1, 1], X); ok(d.reckonersAccount.balanceBits > 4 * (before.reckonersAccount?.balanceBits || 0), lang + ' good and poor Cycles'); validateState(d, W);
  c = await act(c, 'holding:use:h2:own'); ok(c.personalPlaces.length === 1 && c.personalPlaces[0].kind === 'home' && c.holdings.list[1].home === c.personalPlaces[0].id, lang + ' a home to go into'); ok(E.playerView(c).properties.list[1].monthBits === 0, 'no rent from your own home');
  const inside = structuredClone(c); inside.personalPlaces[0].inside = true; await no(inside, 'holding:sell:h2', 'holding_occupied');
  c = await act(c, 'holding:use:h2:let'); ok(!c.personalPlaces.length && !c.holdings.list[1].home, lang + ' let again, and no key'); const sold = await act(c, 'holding:sell:h2'); ok(sold.purse.bits === 27000 && sold.holdings.list.length === 1, lang + ' nine tenths'); const none = await act(sold, 'holding:sell:h1'); ok(!none.holdings && none.purse.bits === 54000, lang + ' nothing left');
  const far = structuredClone(a); far.location = { ...far.location, placeId: 'silverport', siteId: null }; ok(!E.playerView(far).properties.list[0].here, lang + ' far away'); { let r = null; try { await act(far, 'holding:sell:h1'); } catch (e) { r = e.code || e.message; } ok(r, lang + ' not sold from afar'); }
  // A let sloop sails insured: a storm costs those days. Repairs owed in an older save are still paid from the catch.
  let v = await act(make(lang, 'sentinel-docks'), 'holding:buy:sloop:purse'); v.reckonersAccount = undefined; delete v.reckonersAccount; toCoinsday(v); v.history.turns = 3; const purse = v.purse.bits, storm = runHoldings(v, 3, [1, 1], X); ok(!v.holdings.list[0].owed && v.purse.bits === purse && !v.reckonersAccount && /storm/.test(storm.en) && /tormenta/.test(storm.es), lang + ' a storm costs the days, never the owner’s money'); validateState(v, W); v.holdings.list[0].owed = 400;
  ok(E.playerView(v).properties.list[0].sellBits === 3200, lang + ' and a lower price'); pass(v, 10); runHoldings(v, 3, [6, 6], X); ok(v.holdings.list[0].owed === 400 - 55, lang + ' repairs paid from the catch'); await no(v, 'holding:use:h1:own', 'holding_invalid');
  // The real GM: the seller agrees, and the deed waits under the story. One button, and it goes away once signed.
  const t = (en, es) => lang === 'es' ? es : en, pier = make(lang, 'sentinel-docks'); pier.history.lastExchange = { placeId: 'goldwind', siteId: 'sentinel-docks', player: t('"Four Orsals? Deal, I will buy the sloop."', '"¿Cuatro Orsales? Trato hecho, te compro el balandro."'), reply: t('"Four Orsals, yes."', '«Cuatro Orsales, sí.»') };
  const sale = E.playerView(pier).properties.sale; ok(sale?.id === 'holding:buy:sloop:purse' && sale.price === 4000, lang + ' the deed: ' + sale?.id);
  const signed = await act(pier, sale.id); ok(signed.holdings.list[0].kind === 'sloop' && signed.purse.bits === 56000 && !E.playerView(signed).properties.sale, lang + ' signed once');
  const said = (player, reply, site = 'sentinel-docks', bits = 60000) => { const q = make(lang, site); q.purse.bits = bits; q.history.lastExchange = { placeId: 'goldwind', siteId: site, player, reply }; return E.playerView(q).properties.sale?.id || null; };
  ok(said(t('"Deal, I buy it."', '"Trato hecho, te lo compro."'), t('"This sloop is for sale."', '«Este balandro está en venta.»')) === 'holding:buy:sloop:purse', lang + ' "I buy it"');
  ok(said(t('"I will buy the cottage in the Commons."', '"Compro la casita del Común."'), '', 'commons-harbor') === 'holding:buy:commons-cottage:purse' && said(t('"I want to buy a cottage in the Tangle."', '"Quiero comprar una casita en la Maraña."'), '', 'commons-harbor') === 'holding:buy:tangle-cottage:purse', lang + ' each cottage');
  ok(said(t('"What a pretty sloop."', '"Qué lindo balandro."'), t('"It is my father’s."', '«Es de mi padre.»')) === null && said(t('"Deal, I buy it."', '"Trato hecho, te lo compro."'), t('"The bread is one Bit."', '«El pan cuesta una Ola.»')) === null && said(t('"I buy the sloop."', '"Compro el balandro."'), '', 'commons-harbor') === null && said(t('"I buy the sloop."', '"Compro el balandro."'), '', 'sentinel-docks', 100) === null, lang + ' no deed without a sale, a yard and the money');
  // The limit, and tampering.
  let full = make(lang); full.purse.bits = 1e6; for (let i = 0; i < HOLDING_LIMIT; i++) full = await act(full, 'holding:buy:tangle-cottage:purse'); await no(full, 'holding:buy:tangle-cottage:purse', 'holding_full');
  for (const f of [q => q.holdings.list[0].kind = 'castle', q => q.holdings.list[0].use = 'run', q => q.holdings.list[1].id = 'h1', q => q.holdings.list[0].owed = -5, q => q.holdings.gold = 1]) { const q = structuredClone(a); f(q); let bad = false; try { validateState(q, W); } catch { bad = true; } ok(bad, 'refused: ' + f); }
  // In play: the turn in which it falls due, and what the GM knows.
  const eve = structuredClone(a); toCoinsday(eve); eve.time.elapsedMinutes -= 1; const told = await E.playTurn({ state: eve, action: { type: 'free', text: lang === 'es' ? '*miro el mar un rato*' : '*I watch the sea for a while*' }, narrator: dm, dice: diceRoller([10, 10]) });
  ok(/Coinsday accounts|Cuentas del Monedía/.test(told.response.narration) && told.state.reckonersAccount.balanceBits > 0 && dm.seen.holdings.owned.length === 2, lang + ' in the story');
  ok(told.response.narration.includes(dm.seen.resolution.accounts.settledNow), lang + ' the GM hears the same accounts first');
  { const quiet = await E.playTurn({ state: told.state, action: { type: 'free', text: lang === 'es' ? '*miro el mar*' : '*I watch the sea*' }, narrator: dm, dice: diceRoller([10, 10]) }); ok(!dm.seen.resolution.accounts && dm.seen.holdings.owned.some(o => /already in savings|ya en los ahorros/.test(o.lastAccounts)) && !/Coinsday accounts|Cuentas del Monedía/.test(quiet.response.narration), lang + ' and only once'); }
  { const sells = holdingsContext(W, s, lang, lang === 'es' ? 'quiero comprar una casa' : 'I want to buy a house').forSaleHere; ok(sells.length === 9 && sells.some(x => x.price === (lang === 'es' ? '15 Orsales' : '15 Orsals')) && sells.filter(x => x.at).length === 3 && !JSON.stringify(sells).includes('Bits'), lang + ' prices as people say them, and where the hulls are'); }
  ok( holdingsContext(W, s, lang, 'Hello') === null, lang + ' the GM quotes the real prices');
}
{ const { db, service } = makeService({ narrator: dm }), A = client(service, signIn(db, { email: 'deeds@example.test' }).cookie), made = await A.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'en' }); ok(made.body.view.properties.offers.length >= 6 && !made.body.view.properties.list.length && TRADES.length === 6, 'through the service'); }
console.log(counter.count + ' holdings assertions passed');
