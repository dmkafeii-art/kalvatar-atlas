// Things for other people. Kafeii, 25 December 2026: "I don't want three pairs of boots in my pack; I want one, and Nell
// and Didi to have the others". Bought or given, a thing belongs to whoever it is for, and the save remembers it.
import { engine, CHARACTER, makeCounter, world } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { registerPerson } from '../server/lib/continuity.mjs';
import { validateState } from '../server/lib/state.mjs';

const E = engine(), W = world(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', BOOTS = 'pl-6-2';
let calls = 0, seen = null;
const narrator = { id: 'script', live: false, async interpret() { calls++; return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; }, async narrate(c) { calls++; seen = c; return { proposal: { speaker: null, narration: 'The afternoon goes on, quiet, behind the glass, turn after turn ' + calls + '.', speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = async (s, a) => { calls = 0; const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) }); validateState(JSON.parse(JSON.stringify(r.state)), W); return r; };
const mine = s => s.inventory.filter(i => i.itemId === BOOTS).reduce((n, i) => n + i.qty, 0), has = (s, id) => (s.npcs[id].belongings || []).filter(b => /good boots/i.test(b.name.en)).reduce((n, b) => n + b.qty, 0);
const T = {
  es: { shop: 'Vamos a la zapatería', all: ['Compro 3 pares de botas buenas, uno para Nell, uno para Pim y uno para mí', 'Quiero botas buenas para Nell, para Pim y para mí', 'Queremos botas buenas para los tres', '(botas buenas para los tres, compra 3 pares)'], pay: ['Pago', 'los compro', '(paga ya)'], two: 'Compro unas botas buenas para Nell y para Pim', nell: 'Le compro unas botas buenas a Nell', plain: 'Compro 3 pares de botas buenas',
    give: ['Le doy un par a Nell y otro a Pim', 'Les doy sus botas a Nell y a Pim', '(un par es para Nell y otro para Pim)', 'Un par es para cada uno', 'Reparto las botas', 'Nell y Pim se ponen sus botas'], one: ['Le doy un par de botas buenas a Nell', 'Nell, toma tus botas'], no: ['No le doy las botas a Nell', 'Le doy un beso a Nell', '¿Le doy un par a Nell?', 'Mañana le doy las botas a Nell'] },
  en: { shop: "Let's go to the shoe shop", all: ['I want good boots for Nell, for Pim and for me', 'We want good boots for the three of us'], pay: ['I pay', "I'll take them"], two: 'I buy good boots for Nell and for Pim', nell: 'I buy good boots for Nell', plain: 'I buy 3 good boots',
    give: ['I give a pair to Nell and another to Pim', '(one pair is for Nell and one for Pim)', 'I share out the boots'], one: ['I give good boots to Nell'], no: ["I don't give the boots to Nell", 'I give Nell a kiss', 'Tomorrow I give the boots to Nell'] },
};
for (const [lang, t] of Object.entries(T)) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 2000; n.met = true; n.status = 'companion'; s.party.companions.push(NELL);
  const pim = registerPerson(s, { name: 'Pim', role: { en: 'Guide', es: 'Guía' }, placeId: n.placeId, siteId: n.siteId, turn: 0, limit: 30, status: 'companion' }).id; if (!s.party.companions.includes(pim)) s.party.companions.push(pim); s.npcs[pim].met = true;
  const shop = (await play(s, t.shop)).state, split = (st, a, b, c, msg) => ok(mine(st) === a && has(st, NELL) === b && has(st, pim) === c, `${lang} ${msg}: ${[mine(st), has(st, NELL), has(st, pim)]}`);
  for (const x of t.all) {
    const q = (await play(shop, x)).state; ok(q.history.purchaseOffer?.for?.ids.length === 2 && q.purse.bits === 2000, lang + ' the offer remembers who it is for: ' + x);
    for (const y of [...t.pay, { type: 'choice', choiceId: 'buy:confirm:' + q.history.turns }]) { const r = await play(q, y); split(r.state, 1, 1, 1, `one each, ${x} / ${y.choiceId || y}`); ok(r.response.delta.bits === -300 && calls === 0 && /Nell.*Pim/.test(r.response.narration), lang + ' paid once, and told'); }
    const chat = (await play(q, lang === 'es' ? 'Miro las costuras' : 'I look at the stitching')).state; split((await play(chat, t.pay[1])).state, 1, 1, 1, 'also after a word in between');
  }
  let r = await play((await play(shop, t.two)).state, t.pay[0]); split(r.state, 0, 1, 1, 'two people named, two pairs'); ok(r.response.delta.bits === -200, lang + ' and two paid');
  r = await play((await play(shop, t.nell)).state, t.pay[0]); split(r.state, 0, 1, 0, 'for one person'); ok(r.response.delta.bits === -100, lang + ' and one paid');
  const own = (await play((await play(shop, t.plain)).state, t.pay[0])).state; split(own, 3, 0, 0, 'nobody named: all in the pack');
  for (const x of t.give) { r = await play(own, x); split(r.state, 1, 1, 1, 'handed over: ' + x); ok(r.response.delta.bits === 0 && calls === 0, lang + ' free, at once: ' + x); }
  r = await play(own, { type: 'direction', text: t.give[0] }); split(r.state, 1, 1, 1, 'also as a suggestion');
  for (const x of t.one) split((await play(own, x)).state, 2, 1, 0, 'one pair: ' + x);
  for (const x of t.no) split((await play(own, x)).state, 3, 0, 0, 'nothing changes hands: ' + x);
  split((await play(own, { type: 'choice', choiceId: `give:${BOOTS}:${pim}` })).state, 2, 0, 1, 'the button counts too');
  // The teller knows, and so does the companion's card.
  const after = (await play(own, t.give[0])).state; await play(after, lang === 'es' ? 'Nell, ¿te gustan?' : 'Nell, do you like them?');
  ok(seen.npcs.find(p => p.id === NELL).has.some(b => /otas|oots/.test(b)) && E.playerView(after).npcs[NELL].belongings[0].qty === 1, lang + ' remembered');
}
console.log(counter.count + ' gift assertions passed');
