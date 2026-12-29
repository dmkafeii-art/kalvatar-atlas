// The captain who proposes where to go, takes the ship trading alone, or is somebody the player already knows.
// Invented saves; simulated GM.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { registerPerson } from '../server/lib/continuity.mjs';
import { kindOf } from '../server/lib/holdings.mjs';
import { RIGS } from '../server/lib/ship.mjs';
import { asksMaster, knowsSea, outlook, masterOrder, npcKey, plans, runMasters, sendOff, voyages, wantedChest } from '../server/lib/ship-master.mjs';
import { today } from '../server/lib/working-account.mjs';
import { coinMoney } from '../server/lib/banking.mjs';

const E = engine(), W = E.world, counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en, X = { limits: { bits: 1e9 }, money: coinMoney };
let tells = 'The gulls circle.';
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { dm.seen = c; return { proposal: { narration: tells, speaker: null, speech: [], choices: [], proposals: [], summary: 'The day goes on by the water.' }, usage: {} }; } };
const FAIR = Array(240).fill(5);
const play = async (s, a, luck = FAIR) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm, dice: diceRoller([10, 10, 10]), luck }); r.state = validateState(JSON.parse(JSON.stringify(r.state)), W); return r; };
const act = async (s, choiceId, luck) => (await play(s, { type: 'choice', choiceId }, luck)).state;
const no = async (s, id, code) => { let c = null; try { await act(s, id); } catch (e) { c = e.code; } ok(c === code, id + ' → ' + c + ', not ' + code); };
const make = (lang, bits = 60000) => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-03-02T15:00:00Z')) }); s.location.siteId = 'sentinel-docks'; s.purse = { ...s.purse, bits }; delete s.purse.coins; s.history.turns = 3; return validateState(s, W); };
const person = (s, name, role, extra = {}) => Object.assign(registerPerson(s, { name, role, ...s.location, turn: 2, limit: 200 }), extra);
const ship = s => s.holdings.list[0], view = s => E.playerView(s).properties.list[0].ship;
const owned = async lang => act(await act(await act(make(lang), 'holding:buy:sloop:purse'), 'holding:ship:take:h1:Golondrina'), 'holding:ship:crew:h1');

// Reading the player: orders, questions, and lines that are neither.
for (const [t, op] of [['Oswin, elige tú el rumbo', 'voyage'], ['Llévanos adonde convenga', 'voyage'], ['"Maren, choose the course"', 'voyage'], ['Oswin, encárgate del barco', 'trade'], ['Que Oswin se encargue del barco', 'trade'], ['Take the ship and trade', 'trade'], ['Contrato un capitán', 'captain'], ['I hire a captain', 'captain'], ['Contratamos una tripulación', 'crew'], ['Quiero que Nell sea la capitana', 'name'],
  ['¿Elegimos el rumbo?', null], ['No te encargues del barco', null], ['Miro el barco desde el muelle', null], ['Mañana contrato un capitán', null], ['El capitán se ríe', null]]) ok((masterOrder(t)?.op ?? null) === op, t + ' → ' + masterOrder(t)?.op);
ok(asksMaster('¿Adónde conviene llevar el barco?', []) && asksMaster('Where should we sail?', []) && asksMaster('Oswin, ¿qué sugieres?', ['Oswin']) && !asksMaster('¿Dónde está Nell?', []) && !asksMaster('Miro el barco', []), 'questions about the ship');
ok(voyages(W, 'goldwind').get('southhaven') === 60 && !voyages(W, 'goldwind', 10).has('kaskan') && voyages(W, 'goldwind', 10).get('silverport') === 8, 'the way by sea');

for (const lang of ['es', 'en']) {
  const base = await owned(lang);
  // Without a captain: the voyages worth making, and who could take the helm.
  let s = base; const acts = st => E.affordances(st), voy = st => acts(st).filter(a => a.shipPlan);
  ok(voy(s).length && voy(s).length <= 3 && voy(s).every(a => a.available && a.days > 0), lang + ' voyages to choose: ' + voy(s).map(a => a.label[lang]).join(' | '));
  const crowd = structuredClone(s), mate = person(crowd, 'Tarn Welk', { en: 'Retired sailor', es: 'Marinero retirado' }), cook = person(crowd, 'Pia Holm', { en: 'Baker', es: 'Panadera' }), told = person(crowd, 'Rill Ames', { en: 'Someone you met', es: 'Alguien que conociste' }, { memory: [{ turn: 2, text: 'Grew up on ships and knows these waters.' }] }), cross = person(crowd, 'Vek Sorn', { en: 'Sailor', es: 'Marinero' }, { relationship: { trust: -2, respect: 0, affection: 0, grievances: [] } }), kid = person(crowd, 'Timo Reed', { en: 'A ten-year-old boy, sailor’s son', es: 'Un niño de diez años, hijo de un marinero' }); validateState(crowd, W);
  const asked = view(crowd).seafarers.map(x => x.name.en); ok(asked.includes('Tarn Welk') && asked.includes('Rill Ames') && !asked.includes('Pia Holm') && !asked.includes('Vek Sorn') && !asked.includes('Timo Reed'), lang + ' who knows the sea: ' + asked);
  await no(crowd, 'holding:ship:captain:h1:' + npcKey(cook.id), 'ship_not_sailor'); await no(crowd, 'holding:ship:captain:h1:' + npcKey(kid.id), 'ship_not_sailor');
  const helm = await play(crowd, L(lang, 'I want Tarn to be the captain', 'Quiero que Tarn sea el capitán')); ok(ship(helm.state).ship.captain === mate.id && /Tarn/.test(helm.response.narration), lang + ' Tarn takes the helm, said in the story: ' + helm.response.narration);
  const baker = await play(crowd, L(lang, 'I want Pia to be the captain', 'Quiero que Pia sea la capitana')); ok(!ship(baker.state).ship.captain && /Pia/.test(baker.response.narration), lang + ' the baker does not, and it is said');
  const hired = await play(s, L(lang, 'I hire a captain', 'Contrato un capitán')); ok(ship(hired.state).ship.captain && hired.response.choices.some(c => c.id.startsWith('voyage:')), lang + ' a captain hired in the story, and proposals follow: ' + hired.response.choices.map(c => c.label));
  s = await act(base, 'holding:ship:captain:h1'); const cap = s.npcs[ship(s).ship.captain], first = cap.name[lang].split(' ')[0];
  // "Where do we go?": the captain's own ideas are the buttons, and the GM hears them.
  const ask = await play(s, L(lang, '"' + first + ', where should we sail?"', '"' + first + ', ¿adónde conviene navegar?"')); const lead = ask.response.choices.slice(0, 3).map(c => c.id);
  ok(lead.filter(id => id.startsWith('voyage:')).length >= 1 && lead.some(id => id.startsWith('holding:ship:trade:')) && dm.seen.resolution.shipAdvice?.options.length === 3 && ask.state.location.placeId === 'goldwind' && ask.state.purse.bits === s.purse.bits, lang + ' proposals as buttons: ' + ask.response.choices.map(c => c.label).join(' | '));
  const plain = await play(s, L(lang, '"What a day."', '"Qué día."')); ok(!dm.seen.resolution.shipAdvice, lang + ' not every turn is about the ship');
  // One tap, or "you choose the course": loads, sails, sells.
  const best = voy(s)[0], go = await play(s, L(lang, first + ', choose the course', first + ', elige tú el rumbo')); ok(go.state.location.placeId === best.to && ship(go.state).placeId === best.to && go.state.time.elapsedMinutes - s.time.elapsedMinutes === best.days * 1440, lang + ' the captain chose ' + best.to + ': ' + go.response.narration);
  const back = await play(go.state, { type: 'choice', choiceId: voy(go.state)[0].id }); ok(/(?:Sold|Vendido)/.test(back.response.narration + go.response.narration) && !ship(back.state).ship.cargo.length && back.state.purse.bits > s.purse.bits - 100, lang + ' and back, sold on arrival: ' + back.response.narration);
  // Trading alone.
  await no(base, 'holding:ship:trade:h1:near:500:purse', 'ship_no_captain'); await no(s, 'holding:ship:trade:h1:near:500:savings', 'bank_insufficient_funds'); await no(s, 'holding:ship:trade:h1:moon:500:purse', 'holding_invalid'); await no(s, 'holding:ship:trade:h1:near:0:purse', 'holding_invalid');
  const inside = structuredClone(s); inside.personalPlaces[0].inside = true; await no(inside, 'holding:ship:trade:h1:near:500:purse', 'holding_occupied');
  const chest = view(s).chest.near.chest; ok(chest > 0 && view(s).chest.near.month > view(s).chest.let, lang + ' a chest is suggested: ' + chest); await no(s, 'holding:ship:trade:h1:near:50:purse', 'ship_no_trade');
  const off = await play(s, L(lang, first + ', take charge of the ship', first + ', encárgate del barco')); let t = off.state; ok(t.purse.bits === s.purse.bits - chest && ship(t).ship.run && t.npcs[cap.id].status === 'away' && /(?:First port|Primer puerto)/.test(off.response.narration), lang + ' off it goes: ' + off.response.narration);
  ok(!acts(t).some(a => a.sail || a.id === 'home:enter:' + t.personalPlaces[0].id) && view(t).run.to, lang + ' neither the ship nor its cabin is here');
  for (const id of ['holding:sell:h1', 'holding:use:h1:let', 'holding:ship:crew:h1', 'holding:ship:load:h1:books:1:purse']) await no(t, id, 'ship_away');
  const purse = t.purse.bits, later = structuredClone(t); later.time.elapsedMinutes += 72 * 1440; const text = runMasters(W, later, 3, Array.from({ length: 240 }, (_, i) => (i * 7 + 4) % 20 + 1), kindOf, X);
  ok(later.purse.bits === purse && later.reckonersAccount?.balanceBits === ship(later).ship.run.made && ship(later).ship.run.made > 0 && /Golondrina/.test(text[lang]) && runMasters(W, later, 3, [], kindOf, X) === null, lang + ' two months: ' + text[lang]); validateState(later, W);
  // Calling it back, from anywhere; the chest comes home.
  const call = await play(later, { type: 'choice', choiceId: 'holding:ship:recall:h1' }); await no(call.state, 'holding:ship:recall:h1', 'holding_invalid'); const home = structuredClone(call.state); home.time.elapsedMinutes += 60 * 1440; const had = home.reckonersAccount.balanceBits, end = runMasters(W, home, 4, FAIR, kindOf, X); validateState(home, W);
  ok(!ship(home).ship.run && ship(home).placeId === 'goldwind' && home.npcs[cap.id].status === 'present' && home.npcs[cap.id].siteId === 'sentinel-docks' && home.personalPlaces[0].placeId === 'goldwind' && home.reckonersAccount.balanceBits >= had + chest, lang + ' home again: ' + end[lang]); ok(voy(home).length, lang + ' and yours to sail');
  // A companion who knows the sea leaves the party with the ship, and nobody is in two places.
  const pal = structuredClone(crowd), m = pal.npcs[mate.id]; m.status = 'companion'; pal.party.companions = [mate.id]; let q = await act(validateState(pal, W), 'holding:ship:captain:h1:' + npcKey(mate.id)); ok(q.party.companions.includes(mate.id), lang + ' still travels with you'); q = await act(q, 'holding:ship:trade:h1:near:3000:purse'); ok(!q.party.companions.length && q.npcs[mate.id].status === 'away', lang + ' until the ship leaves without you');
  for (const hurt of [x => { x.fund = -1; }, x => { x.reach = 'sky'; }, x => { x.gold = 1; }, x => { x.home = 'nowhere'; }]) { const bad = structuredClone(t); hurt(ship(bad).ship.run); let threw = false; try { validateState(bad, W); } catch { threw = true; } ok(threw, lang + ' refused'); }
  // Downtime counts too, and the news come with it.
  const days = await play(t, L(lang, '(let twenty days go by)', '(deja pasar veinte días)')); ok(today(days.state) - today(t) < 5 || /Golondrina/.test(days.response.narration), lang + ' the days let go by bring news');
}
// Years at sea: money only from trade, never broken, better than letting the hull and never absurd.
for (const [kind, chest, reach] of [['sloop', 3000, 'near'], ['coaster', 20000, 'far'], ["merchantman", 150000, 'far']]) {
  let sum = 0, fund = 0, said = 0; const runs = 6, months = 60; for (let i = 0; i < runs; i++) {
    const s = make('en'), c = person(s, 'Maren Quoll', { en: 'Captain', es: 'Al mando' }); s.holdings = { n: 1, list: [{ id: 'h1', kind, placeId: 'goldwind', use: 'own', paid: today(s), boughtTurn: 1, ship: { name: 'Sol', crew: true, captain: c.id, paid: today(s), cargo: [] } }] };
    const see = outlook(W, s, ship(s), reach, 1e7); fund = see.chest; said = see.month; sendOff(W, s, ship(s), { fund, reach, turn: 3 }); let last = 0; let seed = 91 * i + 7; const t0 = Date.now();
    for (let k = 0; k < months; k++) { s.time.elapsedMinutes += 36 * 1440; runMasters(W, s, 3, Array.from({ length: 240 }, () => (seed = seed * 48271 % 2147483647) % 20 + 1), kindOf, X); const r = ship(s).ship.run, bank = s.reckonersAccount?.balanceBits || 0; if (!r || bank + r.fund + ship(s).ship.cargo.reduce((n, c) => n + c.cost, 0) < fund * .35 || ship(s).owed || bank < last) ok(false, kind + ' month ' + k + ' went wrong'); last = bank; validateState(s, W); }
    if (Date.now() - t0 > 20000) ok(false, 'slow'); sum += (s.reckonersAccount?.balanceBits || 0) - 0;
  }
  const month = sum / runs / months, share = month / kindOf(kind).price; console.log(kind, Math.round(month), 'Bits a month,', (share * 100).toFixed(1) + '% of the hull; let: ' + kindOf(kind).month); ok(month > kindOf(kind).month && share < .3, kind + ' ' + share); ok(month > said * .85 && month < said * 1.6, kind + ' brings what was promised: ' + said + ', ' + Math.round(month));
}
{ const s = make('en'); s.holdings = { n: 1, list: [{ id: 'h1', kind: 'merchantman', placeId: 'goldwind', use: 'own', paid: 0, boughtTurn: 1, ship: { name: 'Sol', crew: true, paid: 0, cargo: [] } }] }; plans(W, s, ship(s), { money: 1e6 }); const t = Date.now(); for (let i = 0; i < 20; i++) plans(W, s, ship(s), { money: 1e6 }); ok(Date.now() - t < 1500, 'plans are quick: ' + (Date.now() - t) / 20 + ' ms'); console.log('plan ms', (Date.now() - t) / 20); }
// Close to home a big hull cannot pay its people: it is never offered, and the order is refused.
for (const kind of ['merchantman', 'storm-hull']) { const s = make('en'), c = person(s, 'Maren Quoll', { en: 'Captain', es: 'Al mando' }); s.holdings = { n: 1, list: [{ id: 'h1', kind, placeId: 'goldwind', use: 'own', paid: today(s), boughtTurn: 1, ship: { name: 'Sol', crew: true, captain: c.id, paid: today(s), cargo: [] } }] }; ok(!outlook(W, s, ship(s), 'near', 1e7) && outlook(W, s, ship(s), 'far', 1e7), kind + ' far or not at all'); await no(s, 'holding:ship:trade:h1:near:50000:purse', 'ship_no_trade'); }
// Nothing proposed ever ends in a loss: neither the crossing, nor, when it goes out empty, the round it belongs to.
{ let s = await act(await owned('en'), 'holding:ship:captain:h1'); const start = s.purse.bits; for (let i = 0; i < 12; i++) { const v = E.affordances(s).filter(a => a.shipPlan && a.available)[0]; if (!v) { s.time.elapsedMinutes += 1440; continue; } const was = s.purse.bits, r = await play(s, { type: 'choice', choiceId: v.id }, Array(240).fill(1)); if (/clean profit: about/.test(v.label.en.split(' and the next')[0])) ok(r.state.purse.bits >= was && /covers the damage/.test(r.response.narration), 'worst weather, still a profit: ' + r.response.narration); s = r.state; } ok(s.purse.bits > start, 'twelve voyages in the worst weather: ' + (s.purse.bits - start)); }
// One market for all of them: sisters share it, tell each other where they go, and each still pays its way.
{
  const fleet = n => { const s = make('en'); s.holdings = { n, list: [] }; for (let i = 0; i < n; i++) { const c = person(s, 'Mate ' + 'ABCD'[i], { en: 'Captain', es: 'Al mando' }); s.holdings.list.push({ id: 'h' + (i + 1), kind: 'sloop', placeId: 'goldwind', use: 'own', paid: today(s), boughtTurn: 1, ship: { name: 'Sol ' + 'ABCD'[i], crew: true, captain: c.id, paid: today(s), cargo: [] } }); } return s; };
  const run = n => { const s = fleet(n), said = []; let chest = 0; for (const h of s.holdings.list) { const see = outlook(W, s, h, 'near', 1e7); ok(see, 'ship ' + h.id + ' of ' + n + ' is worth sending'); said.push(see.month); chest += see.chest; sendOff(W, s, h, { fund: see.chest, reach: 'near', turn: 3 }); }
    const daily = structuredClone(s); for (let d = 0; d < 720; d++) { daily.time.elapsedMinutes += 1440; runMasters(W, daily, 3, [], kindOf, X); } validateState(daily, W);
    s.time.elapsedMinutes += 720 * 1440; runMasters(W, s, 3, [], kindOf, X); validateState(s, W); ok(JSON.stringify(daily.holdings) === JSON.stringify(s.holdings) && daily.reckonersAccount.balanceBits === s.reckonersAccount.balanceBits, n + ' ships: day by day or two years at once, the same');
    ok(s.holdings.list.every(h => h.ship.run), n + ' still at it'); return { month: s.reckonersAccount.balanceBits / 20, said }; };
  const [one, two, three, four] = [1, 2, 3, 4].map(run); console.log('sloops together, Bits a month:', [one, two, three, four].map(x => Math.round(x.month) + ' (told ' + x.said + ')').join(' | '));
  ok(two.month > one.month + 400 && three.month > two.month + 400 && four.month > three.month + 100 && three.month < 3 * one.month, 'each adds, and a little less each time');
  ok([one, two, three, four].every(x => x.month >= x.said.reduce((a, b) => a + b, 0) * .85), 'together they bring what was told');
  // An older save keeps its own ledger until it runs out.
  const old = fleet(1); ship(old).ship.sold = [{ good: 'brightleaf', placeId: 'goldwind', day: today(old), lots: 300 }]; validateState(old, W); ok(plans(W, old, ship(old), { money: 1e6, reach: 'near' }).length, 'an older ledger is still read');
}
console.log(counter.count + ' ship master assertions passed');
