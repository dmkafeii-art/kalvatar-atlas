// "La tarta de manzana más grande": a small everyday thing is bought by saying so, the bakery and somebody's mother can be
// visited, and the GM never speaks of actions that are not available. Synthetic people; simulated GM.
import { E, party } from './truth-soak.mjs';
import { makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { withoutMachineTalk } from '../server/lib/visits.mjs';
const counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en;
let tells = 'The awnings move in the breeze.';
const dm = { id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate() { return { proposal: { narration: tells, speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = async (s, a) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm, dice: diceRoller([12, 12, 12]) }); validateState(r.state, E.world); return r; };
for (const lang of ['es', 'en']) {
  const s = party(lang), has = (r, name) => r.state.inventory.find(i => i.name[lang] === name), spent = r => s.purse.bits - r.state.purse.bits;
  for (const [text, name, bits] of L(lang,
    [['I order the biggest apple pie', 'Large apple pie', 5], ['"Give me an apple pie, please"', 'Apple pie', 3], ['(I buy the apple pie)', 'Apple pie', 3], ['I buy two cherry pies', 'Cherry pie ×2', 6], ['We buy a cake', 'Cake', 3]],
    [['Pido la tarta de manzana más grande', 'Tarta de manzana grande', 5], ['"Deme una tarta de manzana, por favor"', 'Tarta de manzana', 3], ['(quiero comprar la tarta de manzana)', 'Tarta de manzana', 3], ['Compro dos tartas de cereza', 'Tarta de cereza ×2', 6], ['Buscamos una pastelería y compramos un pastel', 'Pastel', 3]])) {
    const r = await play(s, text); ok(has(r, name)?.qty === 1 && spent(r) === bits && r.response.delta.bits === -bits, `${lang} "${text}" → ${r.state.inventory.at(-1).name[lang]}, ${spent(r)}`);
  }
  { const r = await play(s, { type: 'direction', text: L(lang, 'I buy the apple pie', 'compro la tarta de manzana') }); ok(spent(r) === 3, lang + ' also from a private note'); }
  for (const text of L(lang, ['Do you like apple pie?', 'I do not buy the pie', 'Tomorrow I buy a pie', 'Nell bakes an apple pie', 'I ask who makes good pies', '"Your mother would love an apple pie."', 'I want to steal a pie'], ['¿Te gusta la tarta de manzana?', 'No compro la tarta', 'Mañana compro una tarta', 'Nell hornea una tarta de manzana', 'Pregunto quién hace buenas tartas', '"A tu mamá le encantaría una tarta de manzana."', 'Quiero robar una tarta', 'Ponme los pies encima'])) {
    const r = await play(s, text); ok(spent(r) === 0 && !r.state.inventory.some(i => /tarta|pie$/iu.test(i.name[lang])), lang + ' buys nothing: ' + text);
  }
  const poor = structuredClone(s); poor.purse = { ...poor.purse, bits: 1 }; delete poor.purse.coins;
  { const r = await play(poor, L(lang, 'I buy an apple pie', 'Compro una tarta de manzana')); ok(r.state.purse.bits === 1 && r.state.inventory.length === poor.inventory.length, lang + ' not without the coins'); }
  { const heard = structuredClone(s); heard.history.lastExchange = { placeId: s.location.placeId, siteId: s.location.siteId, player: L(lang, 'I look for an apple pie', 'Busco una tarta de manzana'), reply: 'x' };
    ok(has(await play(heard, L(lang, 'I buy it', 'La compro')), L(lang, 'Apple pie', 'Tarta de manzana')), lang + ' "it" is what they were talking about'); }
  for (const [text, place] of L(lang, [["Let's look for another bakery", /bakery/i], ["We visit Nell's mother", /mother/i]], [['Busquemos otra pastelería', /pasteler/i], ['Vamos a visitar a la mamá de Nell', /mam/i]])) { const r = await play(s, text); ok(place.test(r.state.history.storyPlace?.name?.[lang] || ''), lang + ' goes there: ' + text + ' → ' + r.state.history.storyPlace?.name?.[lang]); }
  { const r = await play(s, L(lang, "We buy an apple pie and go to Nell's mother's house", 'Compramos una tarta de manzana y vamos a la casa de la mamá de Nell')); ok(spent(r) === 3 && /mam|mother/i.test(r.state.history.storyPlace?.name?.[lang] || '') && has(r, L(lang, 'Apple pie', 'Tarta de manzana')), lang + ' both in one line'); }
  tells = L(lang, 'Nell squeezes your arm. The problem is that right now I do not have the action to buy the pie available. Once they are available, we can settle the purchase.', 'Nell te aprieta el brazo. El problema es que ahora mismo no tengo disponible la acción de comprar la tarta ni la de visitar la casa de la madre de Nell. En cuanto estén disponibles, podemos resolver la compra e ir directamente a la visita.');
  { const r = await play(s, L(lang, '"What a day."', '"Qué día."')); ok(/Nell/.test(r.response.narration) && !/disponible|available/.test(r.response.narration), lang + ' no talk of actions: ' + r.response.narration); }
  tells = 'The awnings move in the breeze.';
}
for (const text of ['No hay mesas disponibles en la taberna.', 'La panadera no está disponible hoy.', 'The baker is not available today.', 'Nell no pierde la acción de vista.']) ok(!withoutMachineTalk(text).removed, 'ordinary words stay: ' + text);
console.log(counter.count + ' treats assertions passed');
