// Nobody is sent from stall to stall again. A GM that never helps ("try another stall") is asked for ordinary things and
// places no list has; within two tries each one must be on offer, reached, or plainly refused. See solo/TRUTH.md.
import { E, party } from './truth-soak.mjs';
import { makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { wantOf } from '../server/lib/wants.mjs';
import { namedAgain } from '../server/lib/trips.mjs';
const counter = makeCounter(), ok = counter.assert, L = (l, en, es) => l === 'es' ? es : en;
let n = 0;
const dm = lang => ({ id: 's', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate() { n++; return { proposal: { narration: L(lang, `Nell looks at awning ${n} and suggests another stall.`, `Nell mira el toldo ${n} y sugiere probar en otro puesto.`), speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } });
const play = async (s, a, lang) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm(lang), dice: diceRoller([12, 12, 12]) }); validateState(r.state, E.world); return r; };
const GOODS = { es: ['un ramo de flores', 'un peluche para Nell', 'un collar sencillo', 'un libro de cuentos', 'velas', 'una canasta', 'té', 'un perfume', 'una pulsera', 'jabón', 'un paraguas', 'una muñeca', 'una caña de pescar', 'una flauta', 'un sombrero', 'una bufanda'], en: ['a bouquet of flowers', 'a stuffed toy for Nell', 'a simple necklace', 'a storybook', 'some candles', 'a basket', 'some perfume', 'a bracelet', 'some soap', 'an umbrella', 'a doll', 'a fishing rod', 'a flute', 'a hat', 'a scarf'] };
const SERVICES = { es: ['Quiero un masaje', 'Pago a un músico para que toque', 'Alquilo un bote de remos', 'Pido que me hagan un retrato'], en: ['I want a massage', 'I pay a musician to play', 'I rent a rowing boat', 'I want a portrait'] };
const PLACES = { es: ['Vamos al parque', 'Vamos a un café', 'Vamos a la librería', 'Vamos a los baños termales', 'Vamos al museo', 'Vamos a una fiesta', 'Vamos al circo', 'Vamos a la iglesia', 'Visitamos al papá de Dessa', 'Vamos a cenar con la mamá de Nell', 'Vamos al planetario', 'Vamos a la pista de hielo'], en: ['We go to the park', 'We go to a museum', 'We go to the church', 'We go to the bookshop', 'We go to the greenhouse', "We visit Dessa's father", 'We go to the planetarium'] };
let tries = 0, asked = 0;
for (const lang of ['es', 'en']) {
  const s = party(lang), within = async (text, done) => { let at = s; for (let i = 1; i <= 2; i++) { const r = await play(at, text, lang); if (done(r)) { tries += i; asked++; return r; } at = r.state; } return null; };
  for (const thing of GOODS[lang]) {
    const text = L(lang, 'I buy ', 'Compro ') + thing, r = await within(text, r => r.state.history.bill || r.state.purse.bits !== s.purse.bits);
    ok(r, `${lang} on offer within two tries: ${text}`); if (!r?.state.history.bill) continue;
    const bill = r.state.history.bill;
    ok(r.state.purse.bits === s.purse.bits && /todavía no se ha cobrado|Nothing has been charged/i.test(r.response.narration) && r.response.choices[0].id === 'bill:pay', `${lang} priced, not charged, first button: ${text}`);
    const paid = await play(r.state, thing.length % 2 ? { type: 'choice', choiceId: 'bill:pay' } : L(lang, 'I pay', 'Pago'), lang);
    ok(paid.state.purse.bits === s.purse.bits - bill.bits && paid.state.inventory.some(i => i.name[lang] === bill.name), `${lang} paid and carried: ${bill.name}`);
  }
  for (const text of SERVICES[lang]) { const r = await within(text, r => r.state.history.bill); ok(r?.state.history.bill.kind === 'service' && r.state.purse.bits === s.purse.bits, `${lang} a service: ${text}`); }
  for (const text of PLACES[lang]) ok(await within(text, r => r.state.history.storyPlace), `${lang} reached: ${text}`);
  // The same wish in other words, with a "yes" in between, and Nell a little fonder each time.
  let c = (await play(s, L(lang, 'I am looking for a music box', 'Busco una caja de música'), lang)).state;
  c = (await play(c, L(lang, 'yes', 'sí'), lang)).state;
  c = (await play(c, L(lang, 'I ask for a music box', 'Quiero una caja de música para Nell'), lang)).state;
  ok(/m[uú]sic/i.test(c.history.bill?.name || ''), lang + ' a wish said another way is the same wish: ' + JSON.stringify(c.history.bill || c.history.requestStall));
  // What is not for sale is refused plainly, and never priced by accident.
  for (const text of L(lang, ['I buy a sword of gold', 'I buy a horse', 'I buy the inn', 'I buy the lighthouse', 'I want to know the truth', 'I want a kiss', 'I need help', 'I buy Nell'], ['Compro una espada de oro', 'Compro un caballo', 'Compro la isla', 'Compro el faro', 'Compro la posada', 'Quiero saber la verdad', 'Quiero un beso', 'Necesito ayuda', 'Compro a Nell'])) { let at = s; for (let i = 0; i < 3; i++) at = (await play(at, text, lang)).state; ok(!at.history.bill && at.purse.bits === s.purse.bits, lang + ' not a stall purchase: ' + text + ' ' + JSON.stringify(at.history.bill)); }
}
for (const text of ['No compro flores', '¿Vendes flores?', 'Quiero hablar con Nell', 'Quiero que me cuentes algo', 'Vendo un collar', 'Me gusta el té', 'I want to go home', 'I need to sleep', 'Quiero ir a la playa', '"Yo necesito algo de ti"', 'Busco al capataz', 'Look for somewhere to eat', 'I get a firm offer', '*La miro largo rato y le acaricio el pelo antes de hablar* "Quiero una noche como esta, contigo, y un beso cada mañana"']) ok(/^¿/.test(text) || wantOf(text) === null, 'no wish to price: ' + text + ' ' + JSON.stringify(wantOf(text)));
for (const text of ['Vamos a la cama', 'Vamos al grano', 'Vamos a la mesa', 'Vamos a la posada', 'No vamos al planetario', '¿Vamos al planetario?', 'Vamos a comer']) ok(namedAgain(text) === null, 'not a place to walk to: ' + text);
console.log(`${counter.count} dead-end assertions passed, ${asked} requests in ${tries} tries`);
