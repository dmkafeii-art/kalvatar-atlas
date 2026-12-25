// Shopping that cannot be settled, and the DM's own voice. Reported by the owner: a player looking for clothes was
// told what "the shop controls" could not do. Synthetic scenes only; no provider call.
import { engine, CHARACTER, makeCounter, world } from './server-helpers.mjs';
import * as C from '../server/lib/continuity.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';

const E = engine(), W = world(), counter = makeCounter(), ok = counter.assert;
const t = (lang, en, es) => lang === 'es' ? es : en, strip = (s, o) => C.stripSystemTalk(s, o).text;
const reply = (narration, extra = {}) => ({ narration, speaker: null, choices: [], proposals: [], summary: narration.slice(0, 120), ...extra });
let told = null, asked = null;
const play = (state, text, say = 'The harbor hums.') => E.playTurn({ state, action: { type: 'free', text }, dice: diceRoller([10]), narrator: { id: 'script', live: false,
  async interpret(ctx) { asked = ctx; return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(ctx) { told = ctx; return { proposal: typeof say === 'string' ? reply(say) : say, usage: {} }; } } });
function start(lang, bits = 5000) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), nell = s.npcs['local:nell'];
  s.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; s.history.focus = nell.id; s.purse.bits = bits; return s;
}
const goods = W.marketAt('goldwind'), clothes = goods.find(g => /^working clothes/i.test(g.name.en)), bread = goods.find(g => /^a loaf of bread$/i.test(g.name.en));

// ---------------------------------------------------------------- the DM is not a program
{
  const scene = 'Pim lowers her hand. "Let us find somewhere that sells it," she says.', escena = 'Pim baja la mano. "Busquemos dónde lo vendan", dice.';
  for (const [talk, story] of [
    ["I'll keep shopping straightforward. Unfortunately, the harbor currently has no clothing purchase available in its shop controls. I can't deduct the money or add an outfit until a clothing vendor is available.", scene],
    ['The purchase menu does not list gowns right now.', scene], ['I cannot process that payment yet.', scene], ['There are no available actions for that.', scene],
    ['No puedo descontar el dinero ni agregar un conjunto.', escena], ['Mantendré la compra más breve. No aparece en los controles de la tienda.', escena], ['No es posible registrar la compra en este momento.', escena],
  ]) ok(strip(talk + '\n\n' + story) === story, 'kept out of the story: ' + talk.slice(0, 50));
  for (const line of [
    '"I can\'t charge you for that," says the clerk, closing the ledger.', '"No puedo cobrarle eso", dice la escribana.', '—No puedo cobrarte eso —dice el chico.', 'You read the note. I will wait for you at the old well.',
    'I have fought a kraken. I will not run from a tax collector.', 'The clerk adds your name to the register and deducts the tithe.', 'Puedes registrar el barco en la oficina del puerto.', 'The shop shutters rattle. A tailor waves you in.', 'She controls the crane with one hand.',
  ]) ok(strip(line) === line, 'the story is untouched: ' + line.slice(0, 50));
}
for (const lang of ['en', 'es']) {
  // A private note next to an action deserves a clean answer; only the bookkeeping is removed from it.
  const aside = t(lang, '[GM: You carry 5,000 Bits.]', '[GM: Llevas 5000 Olas.]'), scene = t(lang, 'You cross the quay.', 'Cruzas el muelle.');
  let r = await play(start(lang), t(lang, '(how many coins do I have?) I cross the quay', '(¿cuántas monedas tengo?) Cruzo el muelle'), scene + ' ' + aside);
  ok(r.response.narration.includes('5'), lang + ' the answer to a private note is kept');
  r = await play(start(lang), t(lang, 'I cross the quay', 'Cruzo el muelle'), scene + ' ' + aside);
  ok(r.response.narration === scene, lang + ' an unasked aside is not');
  r = await play(start(lang), t(lang, '(how many coins do I have?) I cross the quay', '(¿cuántas monedas tengo?) Cruzo el muelle'), scene + ' ' + t(lang, '[GM: That was not recorded in the game state.]', '[GM: Eso no quedó registrado en el estado del juego.]'));
  ok(r.response.narration.startsWith(scene) && !/game state|estado del juego/.test(r.response.narration), lang + ' records are never the answer');
}

// ---------------------------------------------------------------- what is on sale is on sale in any language
for (const save of ['en', 'es']) for (const text of ['I look for a dress shop', 'Busco una tienda de vestidos', 'Take me somewhere to buy clothes', 'Llévame a una tienda de ropa']) {
  const r = await play(start(save), text);
  ok((r.state.history.clothingShop || /working clothes|ropa de trabajo/i.test(r.response.narration)) && r.response.delta.bits === 0, save + ' save, a shop or its real goods: ' + text);
  ok(E.affordances(r.state).some(a => a.id === 'buy:' + clothes.id), save + ' save, and they can be bought there: ' + text);
}
for (const save of ['en', 'es']) for (const text of ['I look for a stall that sells bread', 'Busco un puesto donde comprar pan']) {
  await play(start(save), text);
  ok(told.resolution.market?.onSale.some(g => /bread|pan/i.test(g)) && told.resolution.market.bought === false, save + ' save, the narrator knows the real goods: ' + text);
  const p = buildPrompt('narrate', told); ok(p.turn.length <= BUDGET.narrate.turn && p.turn.includes('onSale'), 'inside the prompt budget');
}
await play(start('en'), 'I look at the ships'); ok(!told.resolution.market, 'no market note when nobody is shopping');
{ const r = await play(start('en'), 'I buy a loaf of bread'); ok(r.response.delta.bits === -bread.price, 'a purchase that is done is told as done'); }

// ---------------------------------------------------------------- purchases said the way people say them
for (const [text, item, qty] of [
  ['Le compro pan a Nell', bread, 1], ['Quiero comprarle ropa a Nell', clothes, 1], ["I'll buy her a loaf of bread", bread, 1], ['Nell, compro la ropa', clothes, 1], ['Nell, I buy a loaf of bread', bread, 1],
  ['(sin más charla, por favor) Compro la ropa', clothes, 1], ['(I do not want to talk about collars) I buy the clothes', clothes, 1], ['Compro la ropa por 2 Mareas', clothes, 1], ['Compro 2 panes', bread, 2],
]) {
  const s = start('en'), r = await play(s, text);
  ok(s.purse.bits - r.state.purse.bits === item.price * qty && (r.state.inventory.find(i => i.itemId === item.id)?.qty || 0) + Object.values(r.state.npcs).flatMap(n => n.belongings || []).reduce((n, b) => n + b.qty, 0) === qty, 'bought at the listed price: ' + text);
}
for (const text of ["(don't pay yet) I buy the clothes", '(no pagues todavía) Compro la ropa', '(espera) Compro la ropa', '(how much is it?) I buy the clothes']) {
  const s = start('en'), r = await play(s, text); ok(r.state.purse.bits === s.purse.bits, 'held back by the note: ' + text);
}
{
  const coat = goods.find(g => /oilskin/i.test(g.name.en)), s = start('en'), r = await play(s, 'I buy an oilskin coat for 2 Bits');
  ok(r.state.purse.bits === s.purse.bits && r.response.narration.includes(String(coat.price)), 'never charged more than the player named');
  const p = start('en', 1), q = await play(p, 'I buy the clothes'); ok(q.state.purse.bits === 1 && !q.state.inventory.some(i => i.itemId === clothes.id), 'nor more than they carry');
}
for (const [lang, text, real] of [['en', 'I buy a sapphire gown', /everyday clothes/], ['es', 'Compro un vestido de zafiro', /Ropa buena/], ['en', 'Compro un vestido de zafiro', /everyday clothes/]]) {
  const s = start(lang), r = await play(s, text);
  ok(real.test(r.response.narration) && r.state.purse.bits === s.purse.bits && !/market|available|mercado|disponible|control/i.test(r.response.narration), lang + ' an honest answer with the real goods: ' + text);
}
{ const s = start('en'), r = await play(s, 'I buy a talking whale'); ok(/Nobody here sells that/.test(r.response.narration) && r.state.purse.bits === s.purse.bits, 'and a plain no when there is nothing like it'); }
console.log(`${counter.count} shopping and voice assertions passed`);
