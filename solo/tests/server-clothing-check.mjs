// Clothes and boots by quality. Kafeii, 21 December 2026: decent everyday clothes at 1 to 1½ Anchors; 2 to 15
// Anchors is high fashion; good boots at 1 Anchor. Published prices are read from the Atlas price list.
import { engine, CHARACTER, makeCounter, world } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { coinAmounts } from '../server/lib/continuity.mjs';
import { buildGoods, spokenPrice, wantedGarment } from '../server/lib/goods.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';

const E = engine(), W = world(), counter = makeCounter(), ok = counter.assert;
let told = null;
const play = (state, action) => E.playTurn({ state, action: typeof action === 'string' ? { type: 'free', text: action } : action, dice: diceRoller([10]), narrator: { id: 'script', live: false,
  async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(ctx) { told = ctx; return { proposal: { narration: 'x', speaker: null, choices: [], proposals: [], summary: 'x' }, usage: {} }; } } });
function start(lang = 'es', bits = 5000) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), nell = s.npcs['local:nell'];
  s.location = { placeId: nell.placeId, siteId: nell.siteId }; nell.met = true; s.history.focus = nell.id; s.purse.bits = bits; return s;
}
// What costs an Anchor or more is quoted first unless the player named a figure; "Lo compro" closes it.
const buy = async (s, text) => { const r = await play(s, text); return r.state.history.purchaseOffer ? { first: r, ...(await play(r.state, 'Lo compro')) } : { first: null, ...r }; };
const theirs = s => Object.values(s.npcs).flatMap(n => n.belongings || []); // what was bought for somebody is theirs
const got = s => s.inventory.filter(i => i.localId?.startsWith('goods:') || i.itemId).map(i => i.qty + ' ' + (i.localId || { 'pl-6-3': 'goods:clothes-fine', 'pl-6-2': 'goods:boots-good' }[i.itemId] || i.itemId)).join(',');

// ---------------------------------------------------------------- the shelf
const row = re => W.lore.economy.priceList.find(r => re.test(r.item.en)), turning = row(/^clothes fit for the turning/i), boots = row(/^good boots/i);
const price = id => W.good('goods:' + id)?.price;
ok(price('clothes-good') === 100 && price('clothes-fitted') === 150, 'everyday clothes cost 1 and 1½ Anchors');
ok(price('clothes-fine') === turning.bits[0][0] && price('clothes-salon') === turning.bits[0][1] && price('clothes-formal') > price('clothes-fine') && price('clothes-formal') < price('clothes-salon'), 'high fashion stays inside the published range');
ok(price('boots-harbor') === boots.bits[0][0] && price('boots-good') === boots.bits[1][0] && price('boots-good') === 100, 'boots keep both published makes');
ok(new Set(['good', 'fitted', 'fine', 'formal', 'salon'].map(t => price('clothes-' + t))).size === 5 && price('dress-fine') === price('suit-fine'), 'five qualities above working clothes, the same for a dress or a suit');
ok(buildGoods([]).size === 0, 'no price list, no goods');
{ const small = [...W.lore.places].map(p => p.id ?? p).find(id => W.clothesAt(id).length && !W.clothesAt(id).some(g => g.high)); ok(!small || W.clothesAt(small).some(g => g.tier === 'good'), 'smaller ports sell everyday clothes, not high fashion'); }

// ---------------------------------------------------------------- the way people ask
for (const [text, id, bits] of [
  ['Compro ropa buena, cómoda y resistente', 'clothes-good', 100], ['Compro ropa práctica que se vea decente', 'clothes-good', 100], ['I buy good, sturdy clothes', 'clothes-good', 100], ['Compro ropa buena por 1.5 Anclas', 'clothes-fitted', 150],
  ['Compro ropa buena por un Ancla y media', 'clothes-fitted', 150], ['Compro un traje a la medida', 'suit-fitted', 150], ['Compro un vestido', 'dress-good', 100], ['Le compro un vestido a Nell por 1½ Anclas', 'dress-fitted', 150], ['Compro ropa elegante', 'clothes-fine', 200],
  ['I buy a silk dress', 'dress-fine', 200], ['Compro un vestido de gala', 'dress-formal', price('dress-formal')], ['Compro el mejor traje', 'suit-salon', 1500], ['Compro un vestido por 5 Anclas', 'dress-fine', 200], ['Compro botas buenas', 'boots-good', 100], ['Compro unas botas', 'boots-harbor', 10], ['Compro una camisa blanca y un pantalón negro', 'clothes-good', 100],
]) for (const lang of ['es', 'en']) {
  const s = start(lang), r = await buy(s, text), named = /\b(?:por|for)\b/.test(text);
  ok(Boolean(r.first) === (bits >= 100 && !named) && (!r.first || r.first.response.delta.bits === 0 && r.first.response.choices.some(c => c.id.startsWith('buy:confirm:'))), lang + ' the price comes first: ' + text);
  ok(s.purse.bits - r.state.purse.bits === bits && (got(r.state) === '1 goods:' + id || !got(r.state) && theirs(r.state).reduce((n, b) => n + b.qty, 0) === 1 && /Nell/.test(text)), lang + ' save: ' + text); validateState(JSON.parse(JSON.stringify(r.state)), W);
}
{ const r = await buy(start(), 'Compro un vestido para Nell y un traje para mí'); ok(got(r.state) === '1 goods:dress-good,1 goods:suit-good', 'two people, two garments'); }
{ const r = await buy(start(), 'Compro 2 vestidos buenos'); ok(got(r.state) === '2 goods:dress-good' && r.response.delta.bits === -200, 'a number means a number'); }
{ const r = await play(start(), 'Quiero comprar ropa'); ok(r.response.delta.bits === -5, 'plain "clothes" are still the 5-Bit working clothes'); }
for (const text of ['Compro una cota de malla', 'Compro un abrigo encerado']) { const r = await play(start(), text); ok(!got(r.state).includes('goods:'), 'other goods keep their own row: ' + text); }
ok(!wantedGarment('jubon de cuero') && !wantedGarment('leather boots of armor'), 'armor is not clothing');

// ---------------------------------------------------------------- prices first
{
  let r = await play(start(), '¿Cuánto cuesta un vestido?');
  ok(r.response.delta.bits === 0 && ['1 Ancla', '1½ Anclas', '2 Anclas', '15 Anclas'].every(p => r.response.narration.includes(p)), 'asking shows every quality and its price');
  r = await play(start(), 'Cuánto cuesta un vestido fino'); ok(/2 Anclas/.test(r.response.narration) && r.response.delta.bits === 0, 'or just the one asked for');
  r = await play(r.state, 'Lo compro'); ok(got(r.state) === '1 goods:dress-fine' && r.response.delta.bits === -200, 'and "lo compro" buys that same dress');
  r = await play(start(), 'Compro un vestido por 5 Mareas'); ok(r.response.delta.bits === 0 && /1 Ancla/.test(r.response.narration), 'too little: the price, and nothing spent');
  r = await buy(start('es', 90), 'Compro ropa buena'); ok(r.response.delta.bits === 0 && !got(r.state) && r.state.purse.bits === 90, 'never beyond the purse');
}
ok(coinAmounts('1.5 anclas')[0] === 150 && coinAmounts('1,5 Anclas')[0] === 150 && coinAmounts('an anchor and a half')[0] === 150 && coinAmounts('una Ola y media')[0] === undefined && !coinAmounts('1.500 olas').length, 'halves are read, and only when they make whole Bits');
ok(spokenPrice(100, 'es') === '1 Ancla' && spokenPrice(150, 'en') === '1½ Anchors' && spokenPrice(10, 'es') === '1 Marea' && spokenPrice(5, 'es') === '5 Olas', 'prices in the coins people say');

// ---------------------------------------------------------------- they are real clothes
{
  const quoted = (await play(start(), 'Compro botas buenas')).state, labels = E.affordances(quoted).filter(a => a.kind === 'buy').map(a => a.label.es);
  ok(labels.some(l => /^Confirma: .* · 1 Ancla$/.test(l)) && labels.includes('Compra: Botas buenas (1 Ancla)') && !labels.some(l => /1 anclas|0\.1 orsales/i.test(l)), 'the buttons say the price the same way');
  let r = await play(start(), 'Compro un traje a la medida y me lo pongo'); ok(r.response.delta.bits === 0 && /1½ Anclas/.test(r.response.narration), 'buying to wear it shows the price too');
  r = await play(r.state, 'Lo compro y me lo pongo'); const worn = r.state;
  ok(worn.outfit?.worn === 'goods:suit-fitted' && /medida/.test(E.playerView(worn).wornOutfit?.es || ''), 'bought and worn');
  r = await play(start(), { type: 'choice', choiceId: 'buy:goods:clothes-good' }); ok(got(r.state) === '1 goods:clothes-good', 'the button works too');
  ok(E.affordances(r.state).some(a => a.id === 'change:goods:clothes-good' && a.available), 'and can be put on later');
  const broke = start('es', 50); ok(E.affordances(broke).some(a => a.id === 'buy:goods:clothes-good' && !a.available && a.reason === 'purse'), 'too dear is shown as too dear');
}
// ---------------------------------------------------------------- the clothing shop and its keeper (Nova, #184)
for (const lang of ['en', 'es']) for (const text of ['Busco una tienda de vestidos', 'Nell, llévame a una tienda de ropa', 'I look for a dress shop', 'Take me to a tailor', 'Busco un zapatero']) {
  const r = await play(start(lang), text), keeper = r.state.history.clothingShop;
  ok(keeper && r.response.speaker?.id === keeper && r.response.delta.bits === 0 && r.record.calls.length === 0, lang + ' looking for a shop finds one: ' + text);
  const sale = E.affordances(r.state).filter(a => a.id.startsWith('buy:')).map(a => a.id);
  ok(['buy:goods:clothes-good', 'buy:pl-6-2', 'buy:goods:boots-harbor'].every(id => sale.includes(id)), lang + ' with every quality on its shelves: ' + text);
}
for (const lang of ['en', 'es']) {
  const say = (en, es) => lang === 'es' ? es : en, shop = (await play(start(lang), say('I enter the clothing shop', 'Entro en la tienda de ropa'))).state, keeper = shop.history.clothingShop;
  let r = await play(shop, say('How much is a dress?', '¿Cuánto cuesta un vestido?'));
  ok(r.response.speaker?.id === keeper && /1 (?:Anchor|Ancla)\b/.test(r.response.narration) && /1½/.test(r.response.narration) && /15/.test(r.response.narration) && r.response.delta.bits === 0, lang + ' the keeper names the price of each quality');
  r = await play(r.state, say('I buy the good dress', 'Compro el vestido bueno'));
  ok(r.response.speaker?.id === keeper && r.response.delta.bits === 0 && !/×|Confirm/.test(r.response.narration.replace(/^\d+ × /, '')) && /1 (?:Anchor|Ancla)\b/.test(r.response.narration), lang + ' the keeper quotes it by its own name: ' + r.response.narration);
  const inspect = await play(r.state, say('I look at the stitching', 'Miro las costuras'));
  ok(inspect.state.history.purchaseOffer?.explicitOnly === true && inspect.state.history.purchaseOffer.items[0].good, lang + ' the quote keeps its quality while they talk');
  r = await play(inspect.state, say("I'll take it", 'Lo compro')); ok(r.response.delta.bits === -100 && got(r.state) === '1 goods:dress-good', lang + ' and is paid once, when accepted');
  r = await play(shop, say('I buy a dress for 5 Tides', 'Compro un vestido por 5 Mareas')); ok(r.response.speaker?.id === keeper && r.response.delta.bits === 0 && /1 (?:Anchor|Ancla)\b/.test(r.response.narration), lang + ' the keeper turns down too little, and says the price');
  const ctx = E.contextFor(shop, { type: 'free', text: say('Which would you wear?', '¿Cuál usarías tú?') }, E.affordances(shop), []);
  ok(ctx.clothingMarket.some(g => g.price === 1500) && buildPrompt('narrate', { ...ctx, resolution: {} }).turn.length <= BUDGET.narrate.turn, lang + ' the narrator knows the whole shelf, inside its budget');
}
{ const s = start(), ctx = E.contextFor(s, { type: 'free', text: 'Nell, ¿dónde venden vestidos?' }, E.affordances(s), []); ok(ctx.clothingMarket.some(g => g.name === 'Ropa buena de diario' && g.price === 100) && buildPrompt('narrate', { ...ctx, resolution: {} }).turn.length <= BUDGET.narrate.turn, 'and the narrator knows it when it speaks'); }
// ---------------------------------------------------------------- clothes in a scene are not a shop
for (const text of ['Nell, ¿dónde dejaste tu abrigo?', 'Quiero que Nell se ponga el vestido azul', 'Llevo mi abrigo sobre los hombros', 'Me quito las botas y busco una silla', 'I want to take off my coat', 'I take her coat and find a chair', 'I need to wash my shirt', 'Busco a Nell entre la gente, lleva un vestido rojo', '(quiero que Nell use un vestido rojo)'])
  for (const lang of ['es', 'en']) { const s = start(lang), r = await play(s, text); ok(r.response.narration === 'x' && !r.response.action.id?.startsWith('look:'), lang + ' the story goes on: ' + text); }
console.log(`${counter.count} clothing assertions passed`);
