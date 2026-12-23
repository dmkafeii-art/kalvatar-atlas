// One bill at the inn: nights, counted meals, a hot bath and extra water, paid in the player's own words. Synthetic.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { dealExtras, dealServings, dealDays } from '../server/lib/deals.mjs';
const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', pick = (l, en, es) => l === 'es' ? es : en;
let seen = null;
const narrator = { id: 'script', live: false, async interpret() { return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { seen = c; return { proposal: { narration: 'x.', speaker: null, choices: [], proposals: [], summary: 'x' }, usage: {} }; } };
const play = async (s, a) => { const r = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator, dice: diceRoller([10]) }); validateState(r.state, E.world); return r; };
for (const lang of ['en', 'es']) {
  const s0 = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T15:00:00Z')) }), n = s0.npcs[NELL];
  n.met = true; n.status = 'companion'; s0.party.companions.push(NELL); s0.location = { placeId: n.placeId, siteId: n.siteId }; s0.purse.bits = 500; s0.time.elapsedMinutes = 11 * 60;
  const inn = (await play(s0, { type: 'choice', choiceId: E.affordances(s0).find(a => a.available && a.shopVerb === 'enter' && a.venueKind === 'inn').id })).state; inn.history.focus = inn.history.publicInn;
  let s = (await play(inn, { type: 'choice', choiceId: 'lodging:rent' })).state; s = (await play(s, { type: 'choice', choiceId: 'lodging:leave' })).state; s.history.focus = s.history.publicInn;
  const paid = async (text, bits, from = s) => { const r = await play(from, text); ok(from.purse.bits - r.state.purse.bits === bits, lang + ' ' + bits + ' for: ' + text + ' -> ' + (from.purse.bits - r.state.purse.bits)); return r; };
  // The owner's case, in a private note and spoken.
  for (const line of pick(lang, ['(I pay the extra night, the two breakfasts and the hot bath with two extra buckets)', '"I want to pay for another night, two breakfasts and a hot bath with two extra buckets of water."', '*I pay for one more night, two breakfasts and a hot bath with 2 extra buckets*'],
    ['(pago la noche adicional, los dos desayunos y el baño caliente con dos cubos extra)', '"Quiero pagar una noche más, dos desayunos y un baño caliente con dos cubos extra de agua."', '*le pago otra noche, dos desayunos y el baño caliente con 2 baldes extra*'])) {
    const r = await paid(line, 20);
    ok(r.state.lodging.nights === 2 && r.state.lodging.meals.breakfast === 1 && r.state.lodging.guests.includes(NELL), lang + ' one night more, a breakfast for each');
    ok(pick(lang, /hot bath with 2 extra buckets/, /baño caliente con 2 cubos extra/).test(r.response.narration), lang + ' the keeper names it all');
    await paid(line, 0, r.state); // the same words again, moments later
  }
  const ask = await paid(pick(lang, '"How much would another night, two breakfasts and a hot bath be?"', '"¿Cuánto sería otra noche, dos desayunos y un baño caliente?"'), 0);
  const yes = await paid(pick(lang, '"Agreed, here you are."', '"De acuerdo, aquí tienes."'), 19, ask.state); ok(yes.state.lodging.nights === 2, lang + ' the quote is what is paid');
  await paid(pick(lang, '"Agreed, without the bath. I pay."', '"De acuerdo, sin el baño. Pago."'), 16, ask.state);
  const bath = await paid(pick(lang, '*I pay for the hot bath*', '*pago el baño caliente*'), 3); ok(bath.state.lodging.nights === (s.lodging.nights || 1) && !bath.state.lodging.meals, lang + ' a bath alone adds no night');
  const want = await paid(pick(lang, '"Could you prepare a hot bath?"', '"¿Nos preparas un baño caliente?"'), 0); ok(/3/.test(want.response.narration), lang + ' asked for, it is priced and not charged');
  const guest = structuredClone(inn); delete guest.lodging; const g = await paid(pick(lang, '*I pay for a hot bath*', '*pago un baño caliente*'), 3, guest); ok(!g.state.lodging, lang + ' a bath without a room books none');
  await paid(pick(lang, '*I pay for two breakfasts and a hot bath*', '*pago dos desayunos y un baño caliente*'), 0, guest); await paid(pick(lang, '*I pay for two breakfasts and a hot bath*', '*pago dos desayunos y un baño caliente*'), 9);
  const poor = structuredClone(s); poor.purse.bits = 5; await paid(pick(lang, '(I pay another night and a hot bath)', '(pago otra noche y un baño caliente)'), 0, poor);
  // Not an order.
  const nell = structuredClone(s); nell.history.focus = NELL;
  for (const line of pick(lang, ['"I want a bath with you."', '"You smell lovely after the bath."', '"Another night I will tell you."'], ['"Quiero un baño contigo."', '"Hueles rico después del baño."', '"Otra noche te lo cuento."'])) { const r = await paid(line, 0, nell); ok(r.response.action?.kind !== 'deal', lang + ' only talk: ' + line); }
  await paid(pick(lang, '(how much is the bath?)', '(¿cuánto cuesta el baño?)'), 0); ok(/3/.test(seen.publicInn.prices.hotBath), lang + ' the DM knows the price');
  // Who went home is not lodged.
  const off = structuredClone(s); off.npcs[NELL].offDuty = { until: off.time.elapsedMinutes + 600, placeId: off.location.placeId };
  const alone = await paid(pick(lang, '"One more night for us, I pay."', '"Una noche más para nosotros, pago."'), 10, off); ok(!(alone.state.lodging.guests || []).includes(NELL), lang + ' nobody absent is charged');
}
ok(!dealExtras('voy al baño').bath && !dealExtras('un baño de sangre').bath && dealExtras('dos baños calientes').bath === 2 && dealExtras('un baño con un cubo extra').bucket === 1, 'baths are read, errands are not');
ok(dealServings('tres desayunos y una cena').breakfast === 3 && dealServings('una cena').dinner === undefined && dealDays('dos noches más').days === 2, 'counts are read');
console.log(counter.count + ' inn bill assertions passed');
