// Bills the narrator proposes for small things the engine does not know. Synthetic people only.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { buildPrompt, BUDGET } from '../server/lib/narrator/prompt.mjs';
import { readBill } from '../server/lib/receipts.mjs';
const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', pick = (l, en, es) => l === 'es' ? es : en;
let seen = null, reply = {};
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; const p = buildPrompt('narrate', c); ok(p.system.length <= BUDGET.narrate.system && p.turn.length <= BUDGET.narrate.turn, 'within the prompt budget'); return { proposal: { narration: 'x.', speaker: null, choices: [], proposals: [], summary: 'x', ...reply }, usage: {} }; } };
const play = async (s, a) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) }); validateState(r.state, E.world); return r; };
const bill = (name, bits, kind = 'service', npc = null) => [{ type: 'bill', name, bits, kind, npc }];
for (const lang of ['en', 'es']) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s.npcs[NELL];
  n.met = true; s.location = { placeId: n.placeId, siteId: n.siteId }; s.history.focus = NELL; s.purse.bits = 100;
  const massage = pick(lang, 'a massage', 'un masaje'), flowers = pick(lang, 'yellow flowers', 'flores amarillas');
  // Asked: a price and a button, no charge.
  reply = { narration: pick(lang, '"A massage? Four Bits," says the woman.', '"¿Un masaje? Cuatro Olas", dice la mujer.'), proposals: bill(massage, 4) };
  const asked = await play(s, pick(lang, '"I want a massage. How much?"', '"Quiero un masaje. ¿Cuánto cuesta?"'));
  ok(seen.billRule && asked.state.purse.bits === 100 && asked.state.history.bill?.bits === 4 && asked.response.choices[0].id === 'bill:pay', lang + ' priced, first choice, nothing charged');
  ok(asked.response.narration.includes(pick(lang, 'Nothing has been charged yet', 'Todavía no se ha cobrado nada')), lang + ' and it says so');
  reply = {};
  const button = await play(asked.state, { type: 'choice', choiceId: 'bill:pay' }); ok(button.state.purse.bits === 96 && !button.state.history.bill && !E.affordances(button.state).some(a => a.id === 'bill:pay'), lang + ' the button pays once');
  for (const line of pick(lang, ['"Agreed."', '*I pay*', '(I pay for the massage)', '"Here you are, 4 Bits."'], ['"De acuerdo."', '*le pago*', '(pago el masaje)', '"Aquí tienes, 4 Olas."'])) { const r = await play(asked.state, line); ok(r.state.purse.bits === 96 && !r.state.history.bill, lang + ' words pay too: ' + line + ' ' + r.state.purse.bits); }
  for (const line of pick(lang, ['"No, thanks."', '"Nell, you look lovely."', '"And do you use oil?"', '"Maybe later I will pay."'], ['"No, gracias."', '"Nell, te ves hermosa."', '"¿Y usas aceite?"', '"Tal vez luego te pago."'])) ok((await play(asked.state, line)).state.purse.bits === 100, lang + ' no charge: ' + line);
  // Paid in the same line: charged only if the price was already said.
  reply = { narration: pick(lang, 'She rolls up her sleeves.', 'Ella se arremanga.'), proposals: bill(massage, 4) };
  ok((await play(s, pick(lang, '*I pay for a massage*', '*pago un masaje*'))).state.purse.bits === 100, lang + ' an unknown price is never charged by surprise');
  const told = structuredClone(s); told.history.lastExchange = { placeId: s.location.placeId, siteId: s.location.siteId, player: 'x', reply: pick(lang, '"A massage is 4 Bits."', '"El masaje son 4 Olas."') };
  const now = await play(told, pick(lang, '*I pay for the massage*', '*pago el masaje*')); ok(now.state.purse.bits === 96 && !now.state.history.bill && now.response.delta.bits === -4, lang + ' a price said before is');
  ok((await play(told, pick(lang, '(I pay for the massage)', '(pago el masaje)'))).state.purse.bits === 96, lang + ' also from a private note');
  // Goods are kept, once, with no resale.
  reply = { narration: 'x.', proposals: bill(flowers, 2, 'goods') }; const offer = await play(s, pick(lang, '"I want to buy those yellow flowers."', '"Quiero comprar esas flores amarillas."')); reply = {};
  let r = await play(offer.state, { type: 'choice', choiceId: 'bill:pay' }); let got = r.state.inventory.find(i => i.name.en === flowers); ok(got?.qty === 1 && r.state.purse.bits === 98, lang + ' the flowers are in the bag');
  ok(!E.affordances(r.state).some(a => a.kind === 'sell' && JSON.stringify(a).includes(flowers)), lang + ' and cannot be sold back');
  reply = { narration: 'x.', proposals: bill(pick(lang, 'an evening of music', 'música para la noche'), 8) }; r = await play(s, pick(lang, '"I want to hire a musician for tonight."', '"Quiero contratar un músico para esta noche."')); ok(r.state.history.bill?.bits === 8 && r.state.party.companions.length === 0, lang + ' a musician plays, and does not join the party');
  reply = { narration: pick(lang, 'She hands you a talking whale.', 'Te entrega una ballena.') }; r = await play(s, pick(lang, 'I buy a talking whale', 'compro una ballena parlante')); ok(r.state.purse.bits === 100 && !/hands|entrega/.test(r.response.narration), lang + ' what nobody prices is not sold in prose');
  // Refused: greed, treasure, what the engine sells, absent sellers, uninvited bills, two at once.
  const buy = pick(lang, '"I want to buy something."', '"Quiero comprar algo."');
  for (const p of [bill(massage, 900), bill(massage, -5), bill(massage, 0), bill(pick(lang, 'a silver sword', 'una espada de plata'), 5, 'goods'), bill(pick(lang, 'a room for the night', 'un cuarto por la noche'), 1), bill(massage, 4, 'service', 'nobody'), [...bill(massage, 4), ...bill(flowers, 2)], bill('', 3)]) { reply = { narration: 'x.', proposals: p }; r = await play(s, buy); ok(r.state.purse.bits === 100 && !r.state.history.bill && r.state.inventory.length === s.inventory.length, lang + ' refused: ' + JSON.stringify(p).slice(0, 80)); }
  reply = { narration: 'x.', proposals: bill(massage, 4) }; r = await play(s, pick(lang, '"The sea is calm."', '"El mar está en calma."')); ok(!seen.billRule && !r.state.history.bill, lang + ' small talk gets no bill');
  const poor = structuredClone(asked.state); poor.purse.bits = 1; reply = {}; ok((await play(poor, pick(lang, '*I pay*', '*le pago*'))).state.purse.bits === 1, lang + ' no money, no charge');
  const late = structuredClone(asked.state); for (let i = 0; i < 4; i++) { const x = await play(late, '"Mmm."'); Object.assign(late, x.state); if (!x.state.history.bill) delete late.history.bill; } ok(!late.history.bill, lang + ' an unanswered bill lapses');
}
ok(readBill({ name: 'paseo en bote', bits: 6, kind: 'service' }).bill && !readBill({ name: 'krysta azul', bits: 6, kind: 'goods' }).bill, 'read');
console.log(counter.count + ' receipt assertions passed');
