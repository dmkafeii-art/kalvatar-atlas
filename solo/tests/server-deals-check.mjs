// Paying for stays, meals and hires in ordinary words: Kafeii's thirteen acceptance points (22 Dec 2026), in
// both languages, plus the loops, limits and older saves around them. Everything here is synthetic.
import { engine, CHARACTER, makeService, signIn, client, rid } from './server-helpers.mjs';
import { createMockNarrator } from '../server/lib/narrator/mock.mjs';
import { buildPrompt } from '../server/lib/narrator/prompt.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { validateState } from '../server/lib/state.mjs';
import { validateInterpretation } from '../server/lib/narrator/contract.mjs';
import { readDeal, dealDays, bargain, withoutDunning, claimsPayment, DAY } from '../server/lib/deals.mjs';
import { notAnAct } from '../server/lib/engine.mjs';

const E = engine(), mock = createMockNarrator(), failed = []; let count = 0;
const ok = (pass, label) => { count++; if (!pass) failed.push(label); };
const silent = { ...mock, interpret() { throw new Error('model called to interpret'); }, narrate() { throw new Error('model called to narrate'); } };
const play = (state, text, { die = 10, narrator = silent, ...more } = {}) => E.playTurn({ state, action: typeof text === 'string' ? { type: 'free', text } : text, narrator, dice: diceRoller([die]), ...more });
const pick = id => ({ type: 'choice', choiceId: id });
async function atInn(lang, bits = 1000) {
  const s = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, epoch: epochAt(new Date('2026-12-14T15:00:00Z')) });
  s.purse.bits = bits;
  return (await play(s, pick('shop:inn'))).state;
}
const reload = s => validateState(JSON.parse(JSON.stringify(s)), E.world);

const SAY = {
  es: { seven: 'Cobra los próximos siete días.', cycle: 'Quiero pagar una jornada completa.', coin: 'Toma un Ancla por las siete noches.', keep: 'Toma un Ancla por siete noches y quédate con el cambio.', ask: '¿Cuánto por siete noches?',
    less: '¿Qué tal si me descuentas un Tide por pagar todo por adelantado?', yes: 'Trato hecho.', board: 'Reserva la habitación durante siete días con desayuno y almuerzo.', out: 'Salgo de la posada', back: 'Regreso a mi cuarto', breakfast: 'Pido el desayuno', lunch: 'Quiero mi almuerzo',
    twenty: 'Reserva la habitación durante veinte días.', extra: 'Te doy un extra si incluyes los almuerzos.', refuse: 'No quiero pagar siete noches.', later: 'Mañana te pago siete noches.', again: 'Aquí tienes, te pago las siete noches.', us: 'Cobra siete noches con desayuno para Nell y para mí.', week: 'Quiero reservar una semana.', tip: 'Dejo 5 olas de propina.' },
  en: { seven: 'Charge me for the next seven days.', cycle: 'I want to pay for a full Cycle.', coin: 'Take an Anchor for the seven nights.', keep: 'Take an Anchor for seven nights and keep the change.', ask: 'How much for seven nights?',
    less: 'What if you knock a Tide off for paying it all in advance?', yes: 'It’s a deal.', board: 'Reserve the room for seven days with breakfast and lunch.', out: 'I leave the inn', back: 'I return to my room', breakfast: 'I order breakfast', lunch: 'I want my lunch',
    twenty: 'Book the room for twenty days.', extra: 'I’ll give you a little extra if you include lunch.', refuse: 'I don’t want to pay for seven nights.', later: 'I will pay you for seven nights tomorrow.', again: 'Here you go, I pay for the seven nights.', us: 'Charge seven nights with breakfast for Nell and me.', week: 'I want to book a week.', tip: 'I leave 5 Bits as a tip.' },
};

for (const lang of ['es', 'en']) {
  const say = SAY[lang], tag = ' [' + lang + ']';
  // 1. Seven nights in one transaction.
  let base = await atInn(lang), r = await play(base, say.seven), s = r.state;
  ok(base.purse.bits - s.purse.bits === 70 && s.lodging.nights === 7 && s.lodging.expiresAt - s.lodging.startAt === 7 * DAY, 'seven nights, one payment of 70 Bits' + tag);
  ok(!s.lodging.inside && s.history.publicInn === base.history.publicInn, 'paying at the counter keeps the scene at the counter' + tag);
  ok(r.response.speaker?.id === base.history.publicInn && /“/.test(r.response.narration) && r.response.delta.bits === -70, 'the keeper answers and the receipt matches' + tag);
  ok(s.history.outcomes.at(-1).text[lang].includes('-70'), 'the payment is on the record' + tag);
  ok(!s.history.deal && s.history.settled.total === 70, 'the deal is closed' + tag);
  {
    const es = lang === 'es', meal = reload(s), h = meal.history;
    const quote = es ? '«¡Ah, las seis porciones del almuerzo! Dieciocho Olas, claro.» El posadero extiende la mano.' : '“The six servings of lunch! Eighteen Bits, of course.” The keeper holds out a hand.';
    const again = es ? 'Le pago 18 olas por las seis porciones del almuerzo.' : 'I pay 18 Bits for the six servings of lunch.';
    h.focus = h.publicInn;
    h.lastExchange = { ...meal.location, player: es ? 'El almuerzo' : 'Lunch', reply: quote };
    h.replies = [quote];
    const payMeal = (state, line) => play(state, line, { narrator: mock });
    const paid = await payMeal(meal, es ? 'le pago.' : 'I pay him.');
    ok(paid.response.delta.bits === -18 && paid.state.history.recent.at(-1).action === 'bill:pay', 'meal quote takes priority over old receipt' + tag);
    ok(JSON.stringify(paid.state.lodging) === JSON.stringify(meal.lodging), 'no change to room or board' + tag);
    const deliver=await payMeal(reload(paid.state),es?'Trae la comida.':'Bring the food.');
    ok(!deliver.state.table?.items.length&&deliver.state.purse.bits===paid.state.purse.bits,'collect paid meal without a second order'+tag);
    const order=await payMeal(reload(paid.state),es?'Tráeme una comida.':'Bring me a meal.');
    const paused=await payMeal(order.state,es?'(Sigue la escena.)':'(Keep the scene going.)');
    const extra=await payMeal(paused.state,es?'Hablo de mi juventud.':'I talk about my youth.');
    ok(extra.response.delta.bits===-3,'legacy table debit after a private note'+tag);
    const review=es?'(Corrige el cobro duplicado de la comida)':'(Reverse the duplicate meal charge)';
    const reversed=await play(reload(extra.state),review);
    ok(reversed.response.delta.bits===3&&reversed.state.purse.bits===paid.state.purse.bits,'only the second charge reversed'+tag);
    ok((await play(reload(reversed.state),review)).response.delta.bits===0,'cannot reverse twice'+tag);
    const retry = structuredClone(meal);
    retry.history.lastExchange.reply = es ? '«Ya me pagaste, 7 noches. Guarda eso.»' : '“You’ve paid already, 7 nights. Put that away.”';
    ok(readDeal(again).servings.lunch === 6, 'count servings even with intervening words' + tag);
    const short = structuredClone(meal);
    short.purse.bits = 6831;
    short.history.lastExchange.player = again;
    short.history.lastExchange.reply = es ? '«Son 2 Mareas y 4 Olas, y 1 Marea y 8 Olas no alcanza. No ha cambiado de manos ninguna moneda.»' : '“That comes to 2 Tides and 4 Bits, and 1 Tide and 8 Bits does not cover it. No coin has changed hands.”';
    const fixed = await payMeal(reload(short), again);
    ok(fixed.state.purse.bits === 6813 && fixed.response.delta.bits === -18, 'honor original lunch total after board shortfall' + tag);
    ok(JSON.stringify(fixed.state.lodging) === JSON.stringify(short.lodging), 'do not buy board on retry' + tag);
    ok((await payMeal(short, again.replace(es ? 'seis' : 'six', '5'))).state.purse.bits === 6831, 'different serving count needs a fresh price' + tag);
    ok((await payMeal(short, again.replace('18','24'))).state.purse.bits === 6831, 'do not pay the lodging calculation' + tag);
    const recovered = await payMeal(retry, again);
    ok(recovered.response.delta.bits === -18, 'explicit retry after rejected payment' + tag);
    ok((await payMeal(recovered.state, again)).state.purse.bits === recovered.state.purse.bits, 'meal retry only once' + tag);
    ok((await payMeal(retry, again.replace('18', '19'))).state.purse.bits === meal.purse.bits, 'mismatched amount does not buy board' + tag);
  }
  // Loops: the same words again, or a coin offered again, never charge again.
  for (const line of [say.seven, say.again]) { const x = await play(s, line); ok(x.state.purse.bits === s.purse.bits && x.state.lodging.nights === 7, 'already paid, not charged twice: ' + line); s = x.state; }
  // 2. A jornada, like a Cycle, is ten days, never seven.
  s = (await play(base, say.cycle)).state;
  ok(base.purse.bits - s.purse.bits === 100 && s.lodging.nights === 10, 'a jornada is ten nights' + tag);
  s = (await play(base, say.twenty)).state; ok(s.lodging.nights === 20 && s.purse.bits === base.purse.bits - 200, 'twenty nights' + tag);
  r = await play(base, say.week); ok(r.state.purse.bits === base.purse.bits && !r.state.lodging && /jornada|Cycle/.test(r.response.narration), 'a week is asked about, never guessed' + tag);
  // 3. A larger coin, with change.
  r = await play(base, say.coin); ok(base.purse.bits - r.state.purse.bits === 70 && /3 (?:Mareas|Tides)/.test(r.response.narration), 'an Anchor for 70 Bits gives 3 Tides back' + tag);
  // 4. Keep the change, and 8. the keeper remembers.
  r = await play(base, say.keep); s = r.state;
  const keeper = base.history.publicInn;
  ok(base.purse.bits - s.purse.bits === 100 && s.npcs[keeper].memory.some(m => /tip of 30 Bits/.test(m.text)), 'the change stays as a tip and is remembered' + tag);
  ok(r.response.action.steps?.length === 2 && r.response.action.steps[1].bits === -30, 'price and tip are separate lines of the receipt' + tag);
  ok(JSON.stringify(s.npcs[keeper].relationship) === JSON.stringify(base.npcs[keeper].relationship), 'a tip buys no affection' + tag);
  s = (await play((await play(s, say.out)).state, pick('shop:inn'))).state;
  const later = E.contextFor(s, { type: 'free', text: 'Hola' }, E.affordances(s), []);
  ok(later.trade.rememberedTipsBits === 30 && later.npcs.some(n => n.id === keeper && n.memory.length), 'and he still knows it on the next visit' + tag);
  // 5. Bargaining: a question never pays; the roll decides; the answer is final.
  let q = (await play(base, say.ask)).state; ok(q.purse.bits === base.purse.bits && q.history.deal.days === 7 && !q.lodging, 'asking the price costs nothing' + tag);
  const staged = await play(q, say.less, { deferChecks: true }); ok(staged.pending?.selected === 'deal:haggle' && staged.pending.check.skill === 'persuasion', 'the bargain waits for the player’s roll' + tag);
  const pending = { ...structuredClone(q), pendingCheck: { ...staged.pending, baseVersion: 1, requestId: 'x'.repeat(16), requestHash: 'a'.repeat(64), diagnostics: false } }; validateState(pending, E.world);
  const won = await play(pending, staged.pending.action, { resume: staged.pending, die: 19, narrator: mock });
  ok(won.response.check.success && won.state.history.deal.discount === 10 && won.state.purse.bits === base.purse.bits, 'a good roll lowers the price and still pays nothing' + tag);
  s = (await play(won.state, say.yes)).state; ok(base.purse.bits - s.purse.bits === 60 && s.lodging.nights === 7, 'accepting settles the bargained price' + tag);
  const lost = await play(q, say.less, { die: 1, narrator: mock });
  ok(!lost.response.check.success && lost.state.npcs[keeper].relationship.trust === base.npcs[keeper].relationship.trust, 'a bad roll makes no enemy' + tag);
  const third = await play(lost.state, say.less); ok(!third.response.check && third.state.history.deal && third.state.purse.bits === base.purse.bits, 'no rolling the same bargain again' + tag);
  s = (await play(lost.state, say.yes)).state; ok(s.lodging?.nights === 7 && base.purse.bits - s.purse.bits >= 68, 'the first price is still there to accept' + tag);
  // 6. Breakfast and lunch included, 7. coming back to the room, 11. after a reload.
  s = (await play(base, say.board)).state; ok(base.purse.bits - s.purse.bits === 112 && s.lodging.meals.breakfast === 7 && s.lodging.meals.lunch === 7, 'room and board: 70 + 7×2×3 Bits' + tag);
  let paid = s.purse.bits; s = reload(s);
  r = await play(s, say.breakfast); s = r.state; ok(r.response.action.id === 'lodging:meal:breakfast' && s.purse.bits === paid && s.lodging.meals.breakfast === 6, 'the included breakfast is served free' + tag);
  r = await play(s, say.breakfast); ok(r.state.purse.bits === paid && r.state.lodging.meals.breakfast === 6, 'one breakfast a day' + tag); s = r.state;
  s = reload((await play(s, say.out)).state); s = (await play(s, pick('move:commons-harbor'), { narrator: mock })).state;
  s = { ...s, time: { ...s.time, elapsedMinutes: s.time.elapsedMinutes + 2 * DAY } };
  r = await play(s, say.back, { narrator: mock }); s = r.state; ok(s.lodging.inside && s.purse.bits === paid && r.response.action.id === 'lodging:return', 'two days later the room is still his, free' + tag);
  const view = E.playerView(reload(s)); ok(view.lodging.nightsLeft === 5 && view.lodging.board.length === 2 && view.lodging.until, 'the player sees nights, meals and the last day' + tag);
  const ctx = E.contextFor(s, { type: 'free', text: 'Hola' }, E.affordances(s), []); ok(ctx.lodging.nightsLeft === 5 && ctx.lodging.mealsIncluded.length === 2, 'the DM knows nights left and meals' + tag);
  const end = await play({ ...s, time: { ...s.time, elapsedMinutes: s.lodging.expiresAt - 1 } }, pick('wait'), { narrator: mock }); ok(!end.state.lodging, 'the stay ends on its day' + tag);
  // Lunch added later, for an extra.
  s = (await play(base, say.seven)).state; s.history.turns += 6; delete s.history.settled; paid = s.purse.bits;
  r = await play(s, say.extra); ok(r.state.purse.bits === paid && r.state.history.deal.addon && r.state.history.deal.base === 21, 'lunches quoted on nights already paid' + tag);
  s = (await play(r.state, say.yes)).state; ok(s.purse.bits === paid - 21 && s.lodging.nights === 7 && s.lodging.meals.lunch === 7, 'and added without paying the room again' + tag);
  // 9. Not enough coin: nothing moves, and nobody says it did.
  const poor = await atInn(lang, 40); r = await play(poor, say.seven);
  ok(r.state.purse.bits === 40 && !r.state.lodging && !claimsPayment(r.response.narration) && r.response.delta.bits === 0, 'no funds, no charge, no room' + tag);
  // Refusals and plans are not payments.
  for (const line of [say.refuse, say.later]) { const x = await play(base, line, { narrator: mock }); ok(x.state.purse.bits === base.purse.bits && !x.state.lodging, 'not a payment: ' + line); }
  r = await play(base, say.tip); ok(r.state.purse.bits === base.purse.bits - 5 && r.state.npcs[keeper].memory.some(m => /tip of 5 Bits/.test(m.text)), 'a tip on its own' + tag);

  // The save this came from: the DM talked over seven nights with breakfast in prose, and the coin stayed in hand.
  const old = structuredClone(base); const relvin = old.npcs[keeper]; relvin.name = { en: 'Relvin Cloudhaven', es: 'Relvin Cloudhaven' }; old.history.focus = keeper;
  relvin.lastExchange = { player: lang === 'es' ? 'Quiero quedarme siete noches.' : 'I want to stay seven nights.', reply: lang === 'es' ? 'Son setenta olas por las siete noches, desayuno incluido. La moneda sigue en tu mano.' : 'That is seventy Bits for the seven nights, breakfast included. The coin is still in your hand.' };
  if (lang === 'es') relvin.lastExchange.reply = relvin.lastExchange.reply.replace('setenta', '70'); else relvin.lastExchange.reply = relvin.lastExchange.reply.replace('seventy', '70');
  r = await play(reload(old), lang === 'es' ? 'Toma un Ancla y quédate con el cambio.' : 'Take an Anchor and keep the change.');
  ok(old.purse.bits - r.state.purse.bits === 100 && r.state.lodging.nights === 7 && r.state.lodging.meals.breakfast === 7 && r.state.lodging.paidBits === 70, 'an agreement told in prose becomes real on the first payment, promised breakfast kept' + tag);

  // 12. Free text with story around it: paid once, no confirmation, and the DM is held to the ledger.
  const mixed = lang === 'es' ? '*Sonrío y dejo la bolsa en la mesa.* Relvin, cobra los próximos siete días. ¿Quién manda en este puerto?' : '*I smile and set my purse down.* Relvin, charge me for the next seven days. Who runs this harbor?';
  const nag = { ...mock, async narrate(c) { const o = await mock.narrate(c); return { ...o, proposal: { ...o.proposal, narration: lang === 'es' ? 'Relvin mira la moneda. “Serían 70 olas. ¿Quieres pagar ahora?”' : 'Relvin looks at the coin. “That would be 70 Bits. Would you like to pay now?”', speaker: null, speech: [] } }; } };
  r = await play(old, mixed, { narrator: nag }); ok(old.purse.bits - r.state.purse.bits === 70 && !/\?/.test(r.response.narration) && /(?:7 noches|7 nights)/.test(r.response.narration), 'a DM that asks again is overruled by the receipt' + tag);
  const down = { ...mock, async narrate() { throw Object.assign(new Error('down'), { code: 'narrator_unavailable' }); } };
  r = await play(old, mixed, { narrator: down }); ok(old.purse.bits - r.state.purse.bits === 70 && r.response.narration, 'a silent model cannot undo or block a clear payment' + tag);
  const liar = { ...mock, async narrate(c) { const o = await mock.narrate(c); return { ...o, proposal: { ...o.proposal, narration: lang === 'es' ? 'Relvin sonríe. Toma tu ancla y la guarda. El puerto sigue despierto.' : 'Relvin smiles. He pockets your coin. The harbor is awake.', speaker: null, speech: [] } }; } };
  r = await play(old, lang === 'es' ? 'Miro por la ventana y pienso en el mar.' : 'I look out of the window and think of the sea.', { narrator: liar });
  ok(old.purse.bits === r.state.purse.bits && !claimsPayment(r.response.narration), 'the DM cannot tell a payment that did not happen' + tag);

  // 13. Companions stay, and their place in the stay is recorded.
  const pair = structuredClone(base), nell = 'local:nell'; Object.assign(pair.npcs[nell], { met: true, status: 'companion', placeId: pair.location.placeId, siteId: pair.location.siteId }); pair.party.companions = [nell];
  r = await play(pair, say.us); s = r.state; ok(s.party.companions.includes(nell) && s.lodging.guests.includes(nell) && pair.purse.bits - s.purse.bits === 70 + 42, 'two people, one room, two breakfasts a day' + tag);
  s = (await play(s, pick('lodging:return:' + nell), { narrator: mock })).state; ok(s.lodging.inside && s.lodging.guestId === nell && s.party.companions.includes(nell), 'the covered companion goes up without a new invitation' + tag);
  s = (await play(s, pick('lodging:leave'), { narrator: mock })).state; s = (await play(reload(s), pick('move:commons-harbor'), { narrator: mock })).state;
  ok(s.party.companions.includes(nell) && s.lodging.guests.includes(nell), 'and is still along, and still covered, across town' + tag);

  // The clothing counter: change and bargaining on goods use the same rules.
  let shop = (await play((await play(base, say.out)).state, pick('shop:clothing'))).state;
  shop = (await play(shop, lang === 'es' ? '¿Cuánto cuesta la ropa elegante?' : 'How much are fine clothes?')).state; const price = shop.history.purchaseOffer.items[0].price;
  const big = Math.ceil(price / 1000 + 0.001); r = await play({ ...shop, purse: { bits: 5000 } }, lang === 'es' ? `Toma ${big} orsales y quédate con el cambio.` : `Take ${big} Orsals and keep the change.`);
  ok(r.state.purse.bits === 5000 - big * 1000 && r.state.inventory.length === shop.inventory.length + 1, 'goods paid with a big coin, change left as a tip' + tag);
  r = await play({ ...shop, purse: { bits: 5000 } }, lang === 'es' ? '¿Me haces un descuento?' : 'Could I get a discount?', { die: 19, narrator: mock }); const off = r.state.history.purchaseOffer?.discount;
  ok(r.response.check?.success && off > 0, 'goods can be bargained' + tag);
  s = (await play(r.state, lang === 'es' ? 'Me lo llevo' : "I'll take it", { narrator: mock })).state; ok(s.purse.bits === 5000 - price + off, 'and sold at the bargained price' + tag);
}

// Ordinary talk is never an order, and a smaller sum never pays a larger bill.
{
  const s = await atInn('es'), quoted = (await play(s, '¿Cuánto por siete noches?')).state, still = async (from, line) => { const x = await play(from, line, { narrator: mock }); return x.state.purse.bits === from.purse.bits && !x.state.lodging; };
  for (const line of ['He viajado siete días para llegar aquí.', 'Llevo tres noches sin pegar ojo.', 'Le cuento que mi barco sale en cinco días.', 'I am tired after seven days at sea.', 'Toma asiento, amigo.', 'Perfecto.', 'Hace diez noches vi un kraken.']) { ok(await still(s, line), 'no order in: ' + line); ok(!(await play(s, line, { narrator: mock })).state.history.deal, 'no quote for: ' + line); }
  for (const line of ['Pago la mitad ahora.', 'Te pago 5 olas', 'No, es muy caro.', 'Hmm, déjame pensarlo.', 'I will pay half now.', 'Tengo solo 50 olas.']) ok(await still(quoted, line), 'not the full price: ' + line);
  for (const line of ['Sí.', 'Vale, me parece bien.', 'Aquí tienes.', 'Deal, here you go.']) ok((await play(quoted, line)).state.lodging?.nights === 7, 'settles the open price: ' + line);
}
// Hired hands by the day: at the published wage, only for someone who really works for the player.
{
  const s = await atInn('es'); s.npcs['local:scene:9'] = { id: 'local:scene:9', entry: null, saveLocal: true, name: { en: 'Didi', es: 'Didi' }, role: { en: 'Guide', es: 'Guía' }, placeId: s.location.placeId, siteId: s.location.siteId, status: 'companion', met: true, relationship: { trust: 0, respect: 0, affection: 0, grievances: [] }, memory: [], service: { kind: 'guide', since: 1, bits: 0, paid: true } }; s.party.companions = ['local:scene:9'];
  const street = (await play(s, pick('shop:leave'), { narrator: mock })).state;
  street.history.focus = 'local:scene:9';
  for (const line of [
    'Anótame para combate, duelos y navegación. Máximo 15 días de viaje, incluido el regreso.',
    'Apúntame para misiones de quince días.',
    'Te dejo la lista. Tengo quince días disponibles.',
    'Put me down for sailing. At most 15 days of travel including the return.',
    'Put me down for navigation and combat. I have 15 days.',
    'I stay for 15 days.',
    'Didi, eres mi guía. Anótame para quince días.',
    'Te pago la cena. Didi es mi guía durante 15 días.'
  ]) {
    const x = await play(reload(street), line, { narrator: mock });
    ok(x.state.purse.bits === street.purse.bits && !x.state.services?.length && !x.state.history.deal && !x.state.lodging, 'no inferred wages: ' + line + ' ' + x.response.action.id + ' ' + x.response.delta.bits);
  }
  const explicit = await play(reload(street), 'I hire you for 15 days.', { narrator: mock });
  ok(explicit.response.delta.bits === -75 && explicit.state.services?.[0]?.days === 15, 'actual fifteen-day hire');
  const r = await play(s, 'Didi, te pago como guía los próximos siete días.'); ok(s.purse.bits - r.state.purse.bits === 35 && r.state.services[0].npc === 'local:scene:9' && r.state.services[0].days === 7 && !r.state.lodging, 'a guide paid a week of days ahead at 5 Bits');
  ok(E.contextFor(r.state, { type: 'free', text: 'hola' }, E.affordances(r.state), []).trade.services[0].daysLeft === 7, 'the DM sees the guide is paid');
  ok(!(await play(await atInn('es'), 'Alquilo un caballo por siete días.', { narrator: mock })).state.services, 'no horse is rented where the Atlas does not price one');
}
// First sight of the player's people: from the Atlas, once, and never again from someone who knows them.
{
  const s = await atInn('en'), keeper = s.history.publicInn, seen = (people, id = keeper, st = s) => { const x = structuredClone(st); x.character.origin.people = people; return E.contextFor(x, { type: 'free', text: 'Hello' }, E.affordances(x), []).npcs.find(n => n.id === id)?.reaction; };
  ok(/curiosity/.test(seen('pride-kin').firstSight) && /caution|respect/.test(seen('goliaths').firstSight) && /admiration/.test(seen('vorthani').firstSight), 'pride-kin, goliaths and Vorthani are each met in their own way');
  ok(!seen('humans') && !seen('halflings'), 'a common people draws no remark');
  const known = structuredClone(s); known.npcs[keeper].memory.push({ turn: 1, text: 'The player paid in full.' }); ok(seen('pride-kin', keeper, known).knowsPlayer && !seen('pride-kin', keeper, known).firstSight, 'someone who knows the player is not surprised again');
}
// The model may read a wish the parser misses. It can only ask for a quote.
{
  const s = await atInn('es'), reader = { ...mock, async interpret(c) { return { proposal: { affordance: 'deal:propose', intent: 'stay', check: null, deal: { days: 7, meals: ['breakfast'], companions: false } }, usage: {} }; } };
  const r = await play(s, 'Pues mira, me tienes aquí hasta que zarpe el Karnivool, siete lunas mal contadas.', { narrator: reader }); ok(r.state.purse.bits === s.purse.bits && r.state.history.deal?.days === 7, 'an interpreted stay is quoted, never charged');
  const v = validateInterpretation({ affordance: 'deal:propose', deal: { days: 900 } }, { affordances: [{ id: 'deal:propose' }], allowed: {} }); ok(!v.value.deal, 'impossible stays from the model are dropped');
  buildPrompt('interpret', E.contextFor(s, { type: 'free', text: 'x' }, E.affordances(s), []));
}
// 10. Retries through the real service: the same request charges once.
{
  const { db, service } = makeService({ narrator: { ...silent, live: false } }), me = signIn(db, { email: 'deals@example.test' }), api = client(service, me.cookie);
  const made = await api.post('/api/solo/saves', { requestId: rid(), character: CHARACTER, startId: 'goldwind', language: 'es' });
  const id = made.body.save.id, path = '/api/solo/saves/' + id, bitsNow = () => JSON.parse(db.sql.prepare('SELECT state FROM solo_saves WHERE id = ?').get(id).state);
  const rich = bitsNow(); rich.purse.bits = 1000; db.sql.prepare('UPDATE solo_saves SET state = ? WHERE id = ?').run(JSON.stringify(rich), id);
  let version = made.body.save.version; const turn = (action, turnId = rid()) => api.post(path + '/turns', { turnId, expectedVersion: version, action });
  let r = await turn(pick('shop:inn')); version = r.body.version;
  const body = { turnId: rid(), expectedVersion: version, action: { type: 'free', text: 'Toma un Ancla por siete noches con desayuno y quédate con el cambio.' } };
  const both = await Promise.all([api.post(path + '/turns', body), api.post(path + '/turns', body)]);
  const after = await api.post(path + '/turns', body);
  ok(both.some(x => x.status === 200) && after.status === 200 && after.body.replayed === true, 'the same request is replayed, not repeated');
  ok(bitsNow().purse.bits === 900 && bitsNow().lodging.nights === 7, 'one charge for one request, whatever the retries');
  version = after.body.version; const stale = await api.post(path + '/turns', { ...body, turnId: rid() }); ok(stale.status === 409 && bitsNow().purse.bits === 900, 'an old tab cannot pay again');
  const view = (await api.get(path)).body; ok(JSON.stringify(view).includes('"nightsLeft":7'), 'the stay is there when the game is reopened');
}
// Reproduce older journal entries through the live save API. The two
// receipts survive a failed review and the loss of the transient table.
{
  let testTime=Date.now();
  const {db,service}=makeService({narrator:mock,now:()=>testTime}), me=signIn(db,{email:'meals@example.test'}),api=client(service,me.cookie);
  const made=await api.post('/api/solo/saves',{requestId:rid(),character:CHARACTER,startId:'goldwind',language:'es'});
  const id=made.body.save.id,path='/api/solo/saves/'+id+'/turns';
  let version=made.body.save.version;
  const send=async a=>{
    testTime+=15000;
    const body={turnId:rid(),expectedVersion:version,action:typeof a==='string'?{type:'free',text:a}:a};
    const r=await api.post(path,body);
    if(r.status!==200)throw Error('meal audit turn '+r.status+' '+JSON.stringify(r.body).slice(0,180));
    version=r.body.version;
    return r.body.turn;
  };
  await send(pick('shop:inn'));
  const review='(Corrige el cobro duplicado de la comida)';
  for(let i=0;i<2;i++){
    await send('Tráeme una comida.');
    await send('(Sigue la escena.)');
    // Replay a correction that the old engine accepted only as narration.
    db.sql.prepare("UPDATE solo_turns SET response=json_set(response,'$.journal.input.text',?) WHERE save_id=? AND base_version=?").run('(Las seis porciones ya estaban pagadas, no me cobres otra vez.)',id,version-1);
    const charged=await send('Hablo de mi juventud.');
    ok(charged.delta.bits===-3,'a committed automatic debit');
    if(!i)await send('(Volvamos a la mesa.)');
  }
  const saved=JSON.parse(db.sql.prepare('SELECT state FROM solo_saves WHERE id=?').get(id).state);
  delete saved.table; saved.history.outcomes=[]; saved.history.recent=[];
  db.sql.prepare('UPDATE solo_saves SET state=? WHERE id=?').run(JSON.stringify(saved),id);
  const back=await send(review);
  ok(back.delta.bits===6,'journal recovers both disputed charges after state rotation: '+back.narration);
  ok((await send(review)).delta.bits===0,'a fresh request cannot refund either receipt again');
}
ok(dealDays('jornada de trabajo').days == null && dealDays('5 olas al día').days == null && dealDays('hace tres días').days == null, 'work shifts, rates and the past are not stays');
ok(readDeal('Hola, buenos días', { judge: notAnAct }) === null || !readDeal('Hola, buenos días', { judge: notAnAct }).act, 'a greeting is not a deal');
ok(bargain({ id: 'a', relationship: { trust: 5 }, memory: [] }, 7, 70, 10).dc <= bargain({ id: 'a', relationship: { trust: 0 }, memory: [] }, 7, 70, 10).dc, 'trust makes bargaining no harder');
ok(withoutDunning('Relvin sonríe. “Buen viaje. ¿Me pagas ahora?”').text === 'Relvin sonríe. “Buen viaje.”', 'only the nagging is cut, the quote stays');
if (failed.length) { console.error('FAILED ' + failed.length + '/' + count + '\n- ' + failed.join('\n- ')); process.exit(1); }
console.log(count + ' deal checks passed');
