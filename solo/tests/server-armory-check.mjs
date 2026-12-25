// Buying a sword. Owner screenshot, 25 December 2026: "none of the workshops in sight is clearly an armory". The Atlas
// sells arms in the great ports, but the engine had no door to them, so the search went on forever.
import { engine, CHARACTER, makeCounter, world } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';

const E = engine(), W = world(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', SWORD = 'goods:longsword', ROW = 'pl-10-5', ARMS = 'Arms, armor, and firearms';
let calls = 0, line = 'The afternoon goes on by the water, quiet.', seen = null;
const narrator = { id: 'script', live: false, async interpret() { calls++; return { proposal: { affordance: null, intent: 'test', check: null }, usage: {} }; }, async narrate(c) { calls++; seen = c; return { proposal: { speaker: null, narration: line, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = async (s, a) => { calls = 0; const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) }); validateState(JSON.parse(JSON.stringify(r.state)), W); return r; };
const has = s => s.inventory.find(i => (i.localId || i.id) === SWORD)?.qty || 0, tap = id => ({ type: 'choice', choiceId: id });
const T = {
  es: { go: ['Vamos a la armería', 'Vamos a una armería a comprar una espada larga', 'Busco una armería', '(llévanos a la armería)', '(quiero llegar a la armería YA)', 'Busco una espada larga', 'Quiero una espada nueva', 'Vamos a la tienda de armas'], ask: ['Compro una espada larga', 'Quiero una espada larga', '¿Cuánto cuesta una espada larga?', '(quiero comprar una espada larga)', 'Quiero una buena espada'], yes: ['Pago', 'La compro', 'Me la llevo', '(paga ya)', 'sí', 'Pago la espada'], no: ['No quiero una espada', 'Desenvaino mi espada', 'Si compro una espada, ¿me enseñas?', 'Quiero un beso'], nell: 'Quiero una espada larga para Nell', leave: 'Salimos de la armería', shoes: 'Vamos a la zapatería', found: '«Conozco una armería. ¿Vamos a la armería?», pregunta Nell.', talk: 'Miro el puerto', agree: 'Sí, vamos', chat: '¿Qué me recomienda usted para el mar?' },
  en: { go: ["Let's go to the armory", 'I look for an armory', '(take us to the armory)', 'I am looking for a longsword', "Let's go to the weapon shop"], ask: ['I buy a longsword', 'How much is a longsword?', '(I want to buy a longsword)'], yes: ["I'll take it", 'I pay', '(pay now)', 'yes'], no: ["I don't want a sword", 'I draw my sword', 'I want a kiss'], nell: 'I buy a longsword for Nell', leave: 'We leave the armory', shoes: "Let's go to the shoe shop", found: '"I know an armory. Shall we go to the armory?" asks Nell.', talk: 'I look at the harbor', agree: "Yes, let's go", chat: 'What do you suggest for the sea?' },
};
for (const [lang, t] of Object.entries(T)) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  s.location = { placeId: n.placeId, siteId: n.siteId }; s.purse.bits = 11043; n.met = true; n.status = 'companion'; s.party.companions.push(NELL);
  const inside = x => Boolean(x.history.armory);
  for (const x of t.go) { const r = await play(s, x); ok(inside(r.state) && calls === 0 && r.response.delta.bits === 0, `${lang} they arrive: ${x}`); }
  const at = await play(s, t.go[0]), shop = at.state; ok(/(?:espada larga|longsword), 20 (?:Anclas|Anchors)/.test(at.response.narration) && at.response.choices.some(c => c.id === 'buy:' + SWORD) && E.playerView(shop).place.interior.es === 'Armería', lang + ' prices are told and offered');
  ok(E.affordances(shop).filter(a => a.id.startsWith('buy:')).every(a => W.item(a.item).section.en === ARMS), lang + ' an armory sells arms');
  for (const x of t.ask) { const q = await play(shop, x); ok(q.response.delta.bits === 0 && q.state.history.purchaseOffer?.items[0].good === SWORD && q.state.history.purchaseOffer.items[0].id === ROW && calls === 0, lang + ' the price first: ' + x);
    for (const y of [...t.yes, tap('buy:confirm:' + q.state.history.turns)]) { const r = await play(q.state, y); ok(r.response.delta.bits === -2000 && has(r.state) === 1 && calls === 0, `${lang} and it is theirs: ${x} / ${y.choiceId || y}`); } }
  for (const x of t.no) for (const from of [s, shop]) { const r = await play(from, x); ok(r.response.delta.bits === 0 && !r.state.history.purchaseOffer && inside(r.state) === inside(from), lang + ' nothing sold: ' + x); }
  const gift = await play((await play(shop, t.nell)).state, t.yes[0]); ok(has(gift.state) === 0 && gift.state.npcs[NELL].belongings?.[0].name.en === 'Longsword', lang + ' for Nell');
  ok(!inside((await play(shop, t.leave)).state), lang + ' out again'); const shoes = (await play(shop, t.shoes)).state; ok(shoes.history.clothingShop && !inside(shoes), lang + ' one shop at a time');
  const poor = structuredClone(shop); poor.purse.bits = 300; const r = await play(poor, t.ask[0]); ok(r.state.purse.bits === 300 && has(r.state) === 0, lang + ' never beyond the purse');
  line = t.found; const told = await play(s, t.talk); ok(told.response.choices[0].id === 'shop:arms', lang + ' an armory proposed is a button'); line = 'The afternoon goes on by the water, quiet.'; ok(inside((await play(told.state, t.agree)).state), lang + ' and a yes goes there');
  const plain = await play(shop, lang === 'es' ? 'Quiero una espada' : 'I buy a sword'), stock = W.good(SWORD); ok(plain.state.history.purchaseOffer?.items[0].id === 'pl-10-4', lang + ' a plain sword is the soldier\'s');
  ok(stock.price === W.item(ROW).bits[0][0], 'the longsword costs the lowest price the Atlas prints for a good sword');
  const armed = (await play((await play(shop, t.ask[0])).state, t.yes[0])).state, drawn = await play(armed, lang === 'es' ? 'Empuño la espada larga' : 'I wield the longsword'); ok(JSON.stringify(drawn.state.equipped || drawn.state).includes(SWORD) && drawn.response.action.kind === 'equip', lang + ' and it can be drawn');
  await play(shop, t.chat); ok(seen.armory?.sells.length > 5, lang + ' the teller knows what hangs on the wall');
}
{ const small = [...(W.places.values?.() || W.places)].find(p => !W.tradesIn(p.id, ARMS) && W.tradesIn(p.id, 'Clothing')), s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: 'es', origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) });
  s.location = { placeId: small.id, siteId: null }; ok(!E.affordances(s).some(a => a.id === 'shop:arms'), 'no armory where the Atlas sells no arms: ' + small.id); }
console.log(counter.count + ' armory assertions passed');
