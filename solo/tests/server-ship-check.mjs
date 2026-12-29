// A ship of one's own: command, name, cabin, crew and captain on wages, a hold at the Atlas's prices, weather, and the
// gate that knows which island this is. Invented saves; simulated GM.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { kindOf, runHoldings, holdingsContext } from '../server/lib/holdings.mjs';
import { GOODS, RIGS, buyPrice, sellPrice, saleOf, sail, christening, holdUsed } from '../server/lib/ship.mjs';
import { today } from '../server/lib/working-account.mjs';
import { coinMoney } from '../server/lib/banking.mjs';

const E = engine(), W = E.world, counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en, X = { limits: { bits: 1e9 }, money: coinMoney };
let tells = 'The gulls circle.';
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { dm.seen = c; return { proposal: { narration: tells, speaker: null, speech: [], choices: [], proposals: [], summary: 'The day goes on by the water.' }, usage: {} }; } };
const FAIR = Array(240).fill(5), STORM = Array(240).fill(1);
const play = async (s, a, luck = FAIR) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm, dice: diceRoller([10, 10, 10]), luck }); r.state = validateState(JSON.parse(JSON.stringify(r.state)), W); return r; };
const act = async (s, choiceId, luck) => (await play(s, { type: 'choice', choiceId }, luck)).state;
const no = async (s, id, code) => { let c = null; try { await act(s, id); } catch (e) { c = e.code; } ok(c === code, id + ' → ' + c + ', not ' + code); };
const make = (lang, bits = 60000) => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-03-02T15:00:00Z')) }); s.location.siteId = 'sentinel-docks'; s.purse = { ...s.purse, bits }; delete s.purse.coins; s.history.turns = 3; return validateState(s, W); };
const ship = s => s.holdings.list[0], view = s => E.playerView(s).properties.list[0].ship, G = id => GOODS.find(g => g.id === id);

// The goods: every port is real and in the region of its price; nothing can be bought and sold again in the same port at a profit.
for (const g of GOODS) for (const id of g.from) { ok(W.place(id)?.port && buyPrice(W, g, id) > 0, g.id + ' at ' + id); ok(sellPrice(W, g, id) < buyPrice(W, g, id), g.id + ' is no money machine at ' + id); }
ok(sellPrice(W, G('coffee'), 'goldwind') === 900 && buyPrice(W, G('coffee'), 'southhaven') === 200 && !sellPrice(W, G('salt'), 'southhaven'), 'the Atlas’s coffee; no salt past the Company');
ok(christening('Bautizo mi barco como la Golondrina') === 'la Golondrina' && christening('I name my ship Grey Swallow') === 'Grey Swallow' && !christening('¿Mi barco se llama Golondrina?') && !christening('Mi barco se llama así') && !christening('Miro el barco'), 'a christening');

for (const lang of ['es', 'en']) {
  let s = await act(make(lang), 'holding:buy:sloop:purse');
  ok(!view(s).command && view(s).hold === 12, lang + ' it still sails for you'); ok(!E.affordances(s).some(a => a.sail), lang + ' not yours to sail yet');
  await no(s, 'holding:ship:take:h1:', 'ship_name'); await no(s, 'holding:ship:take:h1:' + 'x'.repeat(31), 'ship_name'); await no(s, 'holding:ship:crew:h1', 'holding_invalid'); await no(s, 'holding:ship:take:h9:Sol', 'holding_invalid');
  s = await act(s, 'holding:ship:take:h1:Golondrina'); const cabin = s.personalPlaces[0];
  ok(ship(s).ship.name === 'Golondrina' && cabin.placeId === 'goldwind' && /Golondrina/.test(cabin.name) && s.time.elapsedMinutes === make(lang).time.elapsedMinutes, lang + ' under command, with a cabin');
  const at = (st, id = 'travel:sunhold:own') => E.affordances(st).find(a => a.id === id);
  ok(at(s)?.reason === 'no_crew' && !at(s).available, lang + ' no crew, no sailing');
  const early = await play(s, L(lang, 'We set sail for Sunhold', 'Zarpamos hacia Bastión del Sol')); ok(early.state.location.placeId === 'goldwind' && /crew|tripulaci/.test(early.response.narration), lang + ' and it says why: ' + early.response.narration);
  s = await act(s, 'holding:ship:crew:h1'); await no(s, 'holding:ship:crew:h1', 'holding_invalid'); s = await act(s, 'holding:ship:captain:h1');
  const cap = s.npcs[ship(s).ship.captain]; ok(cap?.met && cap.placeId === 'goldwind' && cap.siteId === 'sentinel-docks' && view(s).captain, lang + ' a captain with a name');
  ok(at(s)?.available && at(s).price === 10 && !at(s, 'travel:kaskan:own') && !at(s, 'travel:thorne-estate:own') === !W.routesFrom('goldwind').some(r => r.to === 'thorne-estate'), lang + ' ready to sail');
  // The hold.
  await no(s, 'holding:ship:load:h1:coffee:1:purse', 'holding_unavailable'); await no(s, 'holding:ship:load:h1:books:13:purse', 'ship_full'); await no(s, 'holding:ship:load:h1:books:2:savings', 'bank_insufficient_funds'); await no(s, 'holding:ship:load:h1:books:0:purse', 'holding_invalid'); await no(s, 'holding:ship:load:h1:gold:1:purse', 'holding_invalid');
  const purse = s.purse.bits; s = await act(s, 'holding:ship:load:h1:books:2:purse'); ok(purse - s.purse.bits === 1000 && holdUsed(ship(s).ship) === 2, lang + ' two crates of books');
  await no(s, 'holding:sell:h1', 'ship_loaded'); await no(s, 'holding:use:h1:let', 'ship_loaded'); await no(s, 'holding:ship:unload:h1:books:3', 'holding_invalid');
  // The crossing: the ship, the cabin, the captain and the hold arrive with the player.
  tells = L(lang, 'You arrive at Frosthold. The harbor smells of wine.', 'Llegas a Bastión de Escarcha. El puerto huele a vino.');
  const r = await play(s, L(lang, 'We set sail for Sunhold', 'Zarpamos hacia Bastión del Sol')); let t = r.state;
  ok(t.location.placeId === 'sunhold' && ship(t).placeId === 'sunhold' && t.personalPlaces[0].placeId === 'sunhold' && t.personalPlaces[0].siteId === null && t.npcs[cap.id].placeId === 'sunhold' && ship(t).ship.cargo[0].lots === 2, lang + ' everything arrives');
  ok(t.time.elapsedMinutes - s.time.elapsedMinutes === 5 * 1440 && /Golondrina/.test(r.response.narration) && dm.seen.resolution.voyage?.ship === 'Golondrina', lang + ' five days, told');
  ok(!/Frosthold|Escarcha/.test(r.response.narration) && /wine|vino/.test(r.response.narration), lang + ' a crossing ends where the ship went: ' + r.response.narration);
  const enter = E.affordances(t).find(a => a.id === 'home:enter:' + cabin.id); ok(enter?.available, lang + ' the cabin is here'); tells = 'x y z.'; const inside = await play(t, { type: 'choice', choiceId: enter.id }); ok(inside.state.personalPlaces[0].inside, lang + ' and it is private');
  ok(!E.affordances({ ...structuredClone(t), location: { placeId: 'goldwind', siteId: 'sentinel-docks' }, personalPlaces: undefined, holdings: t.holdings, npcs: t.npcs }).some(a => a.sail), lang + ' a ship elsewhere does not sail from here');
  // Selling: into the purse, with the profit told; then brightleaf home.
  const before = t.purse.bits; t = await act(t, 'holding:ship:unload:h1:books:1'); ok(t.purse.bits - before === sellPrice(W, G('books'), 'sunhold') && ship(t).ship.sold[0].lots === 1 && ship(t).ship.cargo[0].cost === 500, lang + ' one crate sold');
  t = await act(t, 'holding:ship:load:h1:brightleaf:4:purse'); tells = 'The gulls circle.';
  const home = await play(t, L(lang, 'I sail my ship to Goldwind', 'Navego en mi barco a Ventoro'), STORM); ok(home.state.location.placeId === 'goldwind' && home.state.location.siteId === 'sentinel-docks' && home.state.personalPlaces[0].siteId === 'sentinel-docks', lang + ' back at the docks');
  ok(ship(home.state).owed === 400 && ship(home.state).ship.cargo.find(c => c.good === 'brightleaf').lots === 3 && /storm|tormenta/i.test(home.response.narration), lang + ' a storm: a tenth of the hull and some cargo');
  ok(at(home.state, 'travel:sunhold:own').reason === 'ship_hurt', lang + ' no sailing on a broken hull'); let u = await act(home.state, 'holding:ship:repair:h1:purse'); ok(!ship(u).owed && home.state.purse.bits - u.purse.bits === 400, lang + ' repaired');
  // Wages: Coinsday, savings only, never the purse; what is missing stays owed.
  ok(ship(u).ship.wages > 0 && !u.reckonersAccount, lang + ' ten days at sea, wages of the voyage: ' + ship(u).ship.wages); await no(u, 'holding:ship:dismiss:h1:captain', 'ship_wages');
  const late = structuredClone(u); late.time.elapsedMinutes += 60 * 1440; const rich = late.purse.bits; runHoldings(late, 3, [], X); ok(late.purse.bits === rich && ship(late).ship.wages === ship(u).ship.wages, lang + ' two months at her moorings cost nothing, and the purse is not touched'); const owing = structuredClone(late); ship(owing).ship.wages = 5000; ok(at(validateState(owing, W), 'travel:sunhold:own').reason === 'wages_due', lang + ' a crew owed for months waits on the quay');
  const saved = structuredClone(late); saved.reckonersAccount = { institution: 'reckoners-hall', balanceBits: 50000, openedTurn: 1, lastTurn: 1 }; saved.time.elapsedMinutes += 10 * 1440; const text = runHoldings(saved, 3, [], X); ok(!ship(saved).ship.wages && saved.reckonersAccount.balanceBits < 50000 && /Golondrina/.test(text[lang]) && runHoldings(saved, 3, [], X) === null, lang + ' paid once from the savings: ' + text[lang]);
  u = await act(u, 'holding:ship:wages:h1:purse'); ok(!ship(u).ship.wages, lang + ' or by hand'); u = await act(u, 'holding:ship:dismiss:h1:captain'); ok(!ship(u).ship.captain && u.npcs[cap.id], lang + ' the captain goes, and is still somebody you know');
  // A name said in the story; the hold emptied; the command given back; the sale.
  const named = await play(u, L(lang, 'I name my ship Grey Swallow', 'Bautizo mi barco como Lucero')); ok(ship(named.state).ship.name === L(lang, 'Grey Swallow', 'Lucero') && named.state.personalPlaces[0].name.includes(L(lang, 'Grey Swallow', 'Lucero')), lang + ' christened in the story'); u = named.state;
  ok(JSON.stringify(holdingsContext(W, u, lang)).includes(ship(u).ship.name), lang + ' the GM knows its name');
  for (const c of [...ship(u).ship.cargo]) u = await act(u, 'holding:ship:unload:h1:' + c.good + ':' + c.lots); const let_ = await act(u, 'holding:use:h1:let'); ok(!ship(let_).ship && !let_.personalPlaces.length && ship(let_).use === 'let', lang + ' it sails for you again');
  const sold = await act(u, 'holding:sell:h1'); ok(!sold.holdings && !sold.personalPlaces.length && sold.purse.bits - u.purse.bits === 3600, lang + ' sold');
  for (const hurt of [x => { x.ship.cargo = [{ good: 'coffee', lots: 13, cost: 1 }]; }, x => { x.ship.captain = 'local:ghost'; }, x => { x.ship.power = 1; }, x => { delete x.ship; }, x => { x.use = 'let'; }]) { const bad = structuredClone(u); hurt(ship(bad)); let threw = false; try { validateState(bad, W); } catch { threw = true; } ok(threw, lang + ' refused'); }
  // The gate knows the islands, on land and in talk; people may still speak of them.
  tells = L(lang, 'You finally arrive in Silverport. A gull laughs at you.', 'Por fin llegas a Puerto Plata. Una gaviota se ríe de ti.');
  const land = await play(u, L(lang, '"What a day."', '"Qué día."')); ok(!/Silverport|Plata/.test(land.response.narration) && /gull|gaviota/.test(land.response.narration), lang + ' not on another island: ' + land.response.narration);
  tells = L(lang, 'A sailor says: "You will arrive in Silverport by spring." In the painting, you are in Silverport.', 'Un marinero dice: «Llegas a Puerto Plata en primavera». El mapa de Puerto Plata cuelga de la pared.');
  ok(/Silverport|Plata/.test((await play(u, L(lang, '"What a day."', '"Qué día."'))).response.narration), lang + ' talk of it stands');
  tells = L(lang, 'You enter the bastion of the old wall. A gull laughs.', 'Entras en el bastión de la vieja muralla. Una gaviota se ríe.');
  ok(/bastion|bastión/.test((await play(u, L(lang, '"What a day."', '"Qué día."'))).response.narration), lang + ' a bastion is not Bastion');
}
// A quay has enough of one thing; two months later it wants it again.
{ const s = make('en'), c = G('coffee'), x = { sold: [] }; ok(saleOf(W, s, x, c, 80) === 72000 && saleOf(W, s, x, c, 81) === 72675, 'eighty sacks at the full price'); x.sold = [{ good: 'coffee', placeId: 'goldwind', day: today(s), lots: 160 }]; ok(saleOf(W, s, x, c, 1) === 450, 'then half'); s.time.elapsedMinutes += 73 * 1440; ok(saleOf(W, s, x, c, 1) === 900, 'and later, whole again'); }
// The odds: a captain halves the storms or better; a storm-hull never breaks.
{ const run = (captain, kind = 'coaster') => { let storms = 0; const roll = (seed => () => (seed = seed * 48271 % 2147483647) % 20 + 1)(77); for (let i = 0; i < 4000; i++) { const s = make('en'); s.npcs.c = { name: { en: 'C', es: 'C' }, memory: [], status: 'present' }; s.holdings = { n: 1, list: [{ id: 'h1', kind, placeId: 'goldwind', use: 'own', paid: 0, boughtTurn: 1, ship: { name: 'Ab', crew: true, paid: 0, cargo: [{ good: 'books', lots: 10, cost: 5000 }], ...(captain ? { captain: 'c' } : {}) } }] }; const v = sail(W, s, { holding: 'h1', to: 'sunhold', days: 5 }, 4, Array.from({ length: 60 }, roll), kindOf, { limits: { bits: 1e9 } }); storms += v.hurt ? 1 : 0; if (v.hurt && v.hurt !== kindOf(kind).price / 10) ok(false, 'hull'); } return storms / 4000; };
  const a = run(true), b = run(false); ok(a > .015 && a < .045 && b > .06 && b < .11, 'storms with and without a captain: ' + a + ', ' + b); ok(run(false, 'storm-hull') === 0, 'a Vanris hull holds'); }
// What a full hold leaves after wages: worth sailing, not absurd, against a hull let at a fortieth a month.
{ const s = make('en'); for (const [id, goods, days] of [['coaster', [['coffee', 40], ['sugar', 20]], 62], ['merchantman', [['coffee', 80], ['sugar', 40], ['cotton', 40], ['cacao', 40], ['spices', 40]], 62]]) { const k = kindOf(id), rig = RIGS[id], lots = goods.reduce((n, [g, l]) => n + G(g).space * l, 0); ok(lots <= rig.hold, id + ' fits'); const gain = goods.reduce((n, [g, l]) => n + saleOf(W, s, { sold: [] }, G(g), l) - buyPrice(W, G(g), 'southhaven') * l, 0) - (rig.crew + rig.captain) * days / 36, share = gain / k.price / (days / 36); console.log(id, Math.round(gain), (share * 100).toFixed(1) + '% of the hull a month'); ok(share > k.month / k.price && share < .15, id + ' ' + share); } }
console.log(counter.count + ' ship assertions passed');
