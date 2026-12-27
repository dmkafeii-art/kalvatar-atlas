// Coins changed in words at the Reckoners': the same exchange as the panel. Invented saves.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { digits, readExchange, exchangeAsked, exchangeRepair } from '../server/lib/coin-change.mjs';
const E = engine(), counter = makeCounter(), ok = counter.assert, W = E.world, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
for (const [a, b] of [['quinientas cincuenta y dos', '552'], ['two thousand five hundred', '2500'], ['dos mil olas', '2000 olas'], ['cinco y diez', '5 y 10'], ['three hundred and five', '305']]) ok(digits(a) === b, a + ' → ' + digits(a));
ok(readExchange('Dos Orsales por diez Anclas, cincuenta Mareas y quinientas Olas').bits === 2000 && readExchange('one Orsal into Anchors').get.anchors === 10 && readExchange('2 orsales por 5 anclas').mismatch, 'both sides');
const agreed = { player: '"¿Me ayudas a cambiar 2 orsales?"', reply: '«Claro. Dos Orsales por diez Anclas, cincuenta Mareas y quinientas Olas», repite. «Cuadra justo. Yo pido el cambio.»' };
for (const t of ['cambiame eso', 'cámbiamelas', 'sí, dale', '"¿Me las cambias?"', 'change that']) ok(exchangeAsked(t, agreed)?.get.bits === 500, 'agreed: ' + t);
for (const t of ['no, déjalo', 'cambiemos de tema', 'me cambio de ropa', 'mañana lo cambiamos', '¿cuánto es eso?', 'vamos al mercado', '¿Cómo estás?']) ok(exchangeAsked(t, agreed) === null, 'not asked: ' + t);
ok(exchangeAsked('sí, dale', { player: '¿Vamos?', reply: '¿Vamos ya?' }) === null, 'a yes to something else');
for (const t of ['-2 orsales, +10 anclas, +50 mareas, +500 olas', '• −2 Orsales\n• +10 Anclas\n• +50 Mareas\n• +500 Olas', 'quita 2 orsales y pon 10 anclas, 50 mareas y 500 olas', 'remove 2 Orsals and add 10 Anchors, 50 Tides and 500 Bits']) ok(readExchange(t)?.get?.bits === 500 && readExchange(t).give.orsals === 2, 'a ledger line: ' + t);
ok(readExchange('+10 anclas') === null && readExchange('-2 orsales, +5 anclas').mismatch, 'never coins from nothing');
const told = ['Didi cuenta el cambio. «Diez Anclas, cincuenta Mareas y quinientas Olas.» Entregas los dos Orsales.'], seven = { bits: 7025, coins: { orsals: 7, anchors: 0, tides: 2, bits: 5 } };
for (const t of ['no se actualizaron las monedas en mi inventario', 'corrige mi bolsa', 'actualiza mis monedas', 'the coins in my purse did not change', 'fix my coins']) ok(exchangeRepair(t, told, seven)?.give?.orsals === 2, 'told, not done: ' + t);
ok(exchangeRepair('corrige mi bolsa', ['Cambio hecho: 2 Orsales por 10 Anclas · 50 Mareas · 500 Olas.', ...told], seven).already && exchangeRepair('corrige mi bolsa', ['Hola.'], seven).missing && exchangeRepair('actualiza el mapa', told, seven) === null && exchangeRepair('Corrección de inventario: falta cristal', told, seven) === null, 'once, and only for coins');
const dm = { id: 's', live: false, async interpret() { dm.read = true; return { proposal: { affordance: null }, usage: {} }; }, async narrate(c) { dm.seen = c; return { proposal: { narration: 'The clerk counts twice.', speaker: null, speech: [], choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
for (const lang of ['en', 'es']) {
  const t = (en, es) => lang === 'es' ? es : en, make = (site = 'banking-quarter') => { const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-03-02T15:00:00Z')) }); s.purse = { bits: 60123, coins: { orsals: 60, anchors: 1, tides: 2, bits: 3 } }; s.history.turns = 1; s.location.siteId = site; s.history.lastExchange = { placeId: 'goldwind', siteId: site, ...agreed }; return validateState(s, W); };
  const say = async (s, text) => { dm.read = false; dm.seen = null; const r = await E.playTurn({ state: structuredClone(s), action: { type: 'free', text }, narrator: dm, dice: diceRoller([10, 10]) }); validateState(JSON.parse(JSON.stringify(r.state)), W); return r; };
  const after = { orsals: 58, anchors: 11, tides: 52, bits: 503 };
  let r = await say(make(), t('change that', 'cambiame eso')); ok(same(r.state.purse, { bits: 60123, coins: after }) && dm.seen.resolution.coinExchange.done && !dm.read && /500/.test(r.response.narration), lang + ' done as agreed: ' + r.response.narration);
  r = await say(make(), t('"Change 2 Orsals for 10 Anchors, 50 Tides and 500 Bits, please."', '"Cámbiame 2 Orsales por 10 Anclas, 50 Mareas y 500 Olas, por favor."')); ok(same(r.state.purse.coins, after), lang + ' in one line');
  r = await say(make(), t('(change 2 Orsals for 10 Anchors, 50 Tides and 500 Bits)', '(cambia 2 Orsales por 10 Anclas, 50 Mareas y 500 Olas)')); ok(same(r.state.purse.coins, after) && !dm.seen, lang + ' a private note is free');
  const late = make('sentinel-docks'); late.history.lastExchange = null; late.history.replies = told; r = await say(late, t('(the coins in my purse did not change)', '(no se actualizaron las monedas en mi inventario)')); ok(same(r.state.purse, { bits: 60123, coins: after }) && !dm.seen, lang + ' put right later, elsewhere, for free: ' + r.response.narration);
  r = await say(r.state, t('(fix my coins)', '(corrige mis monedas)')); ok(same(r.state.purse.coins, after), lang + ' and not twice: ' + r.response.narration);
  r = await say(late, t('(change everything into Orsals)', '(cambia todo a Orsales)')); ok(r.state.purse.coins.orsals === 60 && !dm.seen || same(r.state.purse.coins, late.purse.coins), lang + ' everything'); const loose = make('sentinel-docks'); loose.purse = { bits: 7025, coins: { orsals: 0, anchors: 49, tides: 111, bits: 1015 } }; r = await say(loose, t('(change everything into Orsals)', '(cambia todo a Orsales)')); ok(same(r.state.purse, { bits: 7025, coins: { orsals: 7, anchors: 0, tides: 2, bits: 5 } }) && !dm.seen, lang + ' loose change back into Orsals');
  r = await say(make(), t('"Change 2 Orsals for 5 Anchors."', '"Cámbiame 2 Orsales por 5 Anclas."')); ok(r.state.purse.coins.orsals === 60 && r.state.purse.bits === 60123 && dm.seen.resolution.coinExchange.done === false, lang + ' does not add up, nothing moves');
  r = await say(make('sentinel-docks'), t('change that', 'cambiame eso')); ok(r.state.purse.coins.orsals === 60 && /Banking Quarter/.test(dm.seen.resolution.coinExchange.why), lang + ' not at the docks');
  const poor = make(); poor.purse = { bits: 2000, coins: { orsals: 0, anchors: 20, tides: 0, bits: 0 } }; r = await say(poor, t('change that', 'cambiame eso')); ok(same(r.state.purse.coins, poor.purse.coins) && dm.seen.resolution.coinExchange.done === false, lang + ' only the coins one has');
}
console.log(counter.count + ' coin change assertions passed');
