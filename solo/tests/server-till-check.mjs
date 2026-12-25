// Paying at the counter. Owner screenshot, 25 December 2026: the price of three pairs was told, and nothing the player
// wrote ever charged them. Worse, "le pago 3 Anclas por las botas" took the coins and handed over nothing.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';

const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', BOOTS = 'pl-6-2';
let line = 'x', calls = 0;
const narrator = { id: 'script', live: false, async interpret() { calls++; return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; }, async narrate() { calls++; return { proposal: { speaker: null, narration: line, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = (s, a) => { calls = 0; return E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) }); };
const boots = s => s.inventory.filter(i => i.itemId === BOOTS).reduce((n, i) => n + i.qty, 0) + Object.values(s.npcs).flatMap(n => n.belongings || []).reduce((n, b) => n + b.qty, 0);
const T = {
  es: { enter: 'Vamos a la zapatería', calm: 'Le pido que nos muestre con calma lo que tenga', told: 'Los tres pares de botas buenas cuestan 300 bits en total, 100 por cada par. La compra aún no se ha procesado.', quiet: 'La tarde sigue, tranquila, al otro lado del cristal.',
    pay: ['Pago los 3 pares', 'quiero pagar los 3 pares', 'pago', 'Vamos a pagar', 'Nos los llevamos', '(quiero pagar los 3 pares)', '(cóbrame ya)', 'Le pago 3 Anclas por las botas', 'Aquí tiene, 3 Anclas', '*saco la bolsa* Pago los tres pares', 'nos llevamos las buenas'], suggest: 'Pagamos los tres pares',
    ask: ['Quiero botas buenas para Nell, para Didi y para mí', 'Queremos tres pares de botas buenas', '(¿cuánto cuestan 3 pares de botas buenas?)', 'Compramos botas buenas para los tres'], yes: ['Pago los 3 pares', 'pago', 'los compro', '(paga ya)', 'Vamos a pagar'],
    vague: ['Las compro', 'Pago los tres pares', 'Nos llevamos los tres pares', 'Pago las botas'], no: ['No quiero pagar los tres pares', '¿Pagamos los tres pares?', 'Si pago los tres pares, ¿me rebajas?', 'Quiero un beso', 'Mañana pago las botas', 'Queremos salir a pasear'], nell: 'Le pago a Nell 2 Mareas' },
  en: { enter: "Let's go to the shoe shop", calm: 'I ask to be shown everything, slowly', told: 'The three pairs of good boots are 300 bits in all, 100 a pair. Nothing has been charged yet.', quiet: 'The afternoon goes on, quiet, behind the glass.',
    pay: ['I pay for the three pairs', 'I want to pay for the 3 pairs', "We'll take them", '(charge me now)', '(I want to pay for the three pairs)', 'I pay 3 Anchors for the boots'], suggest: 'We pay for the three pairs',
    ask: ['We want three pairs of good boots', 'I want good boots for the three of us', '(how much are 3 pairs of good boots?)'], yes: ['I pay for the 3 pairs', 'I pay', '(pay now)'],
    vague: ['I pay for the three pairs', 'We take the three pairs'], no: ["I don't want to pay for the three pairs", 'Shall we pay for the three pairs?', 'I want a kiss', 'Tomorrow I pay for the boots'], nell: 'I pay Nell 2 Tides' },
};
for (const [lang, t] of Object.entries(T)) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 11343; n.met = true; n.status = 'companion'; s.party.companions.push(NELL);
  const shop = (await play(s, t.enter)).state; line = t.told; const told = (await play(shop, t.calm)).state; line = t.quiet;
  const bought = (r, from, msg) => ok(r.response.delta.bits === -300 && from.purse.bits - r.state.purse.bits === 300 && boots(r.state) === boots(from) + 3 && calls === 0, `${lang} ${msg}: ${r.response.delta.bits}, ${boots(r.state)} pairs`);
  for (const x of t.pay) { bought(await play(told, x), told, 'the price was told, and this pays it: ' + x); }
  bought(await play(told, { type: 'direction', text: t.suggest }), told, 'also as a suggestion');
  for (const x of t.ask) {
    const q = await play(shop, x); ok(q.response.delta.bits === 0 && q.state.history.purchaseOffer?.items[0].qty === 3 && q.response.choices.some(c => c.id.startsWith('buy:confirm:')), `${lang} a dear price is told first, for three: ${x}`);
    for (const y of t.yes) { const r = await play(q.state, y); bought(r, q.state, `${x} / ${y}`); const again = await play(r.state, y); ok(again.response.delta.bits === 0 && boots(again.state) === 3, lang + ' and is charged once: ' + y); }
  }
  for (const x of t.vague) { const r = await play(shop, x); ok(r.response.delta.bits === 0 && r.state.inventory.length === shop.inventory.length && /1 (?:Ancla|Anchor)/.test(r.response.narration), `${lang} with nothing chosen yet, the keeper shows the prices: ${x}`); }
  for (const x of t.no) for (const from of [shop, told]) { const r = await play(from, x); ok(r.response.delta.bits === 0 && boots(r.state) === 0, `${lang} nothing is charged: ${x}`); }
  const poor = structuredClone(told); poor.purse.bits = 90; const r = await play(poor, t.pay[0]); ok(r.state.purse.bits === 90 && boots(r.state) === 0, lang + ' never beyond the purse');
  const tip = await play(told, t.nell); ok(tip.response.delta.bits === -20 && boots(tip.state) === 0, lang + ' coins for Nell are for Nell');
  const kept = await play(s, t.pay[0]); ok(kept.state.purse.bits === s.purse.bits, lang + ' outside a shop there is no counter');
  if (lang === 'es') { const q = (await play(shop, t.ask[0])).state, low = await play(q, 'Le pago 1 Ancla'); ok(low.response.delta.bits === 0 && boots(low.state) === 0, 'too few coins buy nothing'); }
}
console.log(counter.count + ' counter assertions passed');
