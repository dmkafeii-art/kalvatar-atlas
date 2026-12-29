// Money left with an innkeeper is an account, not a line of dialogue: it pays first, by itself, and an aside about it is
// settled by the engine instead of answered with a promise. Synthetic people; simulated GM.
import { engine, CHARACTER, makeCounter } from './server-helpers.mjs';
import { diceRoller } from '../server/lib/rng.mjs';
import { epochAt } from '../server/lib/calendar.mjs';
import { validateState } from '../server/lib/state.mjs';
import { coinTotal } from '../server/lib/banking.mjs';
import { keeperBalance, readDeposit, readTabNote } from '../server/lib/tabs.mjs';
const E = engine(), counter = makeCounter(), ok = counter.assert, NELL = 'local:nell', L = (l, en, es) => l === 'es' ? es : en;
let reply = {}, seen = null, calls = 0;
const dm = { id: 's', live: false, async interpret() { calls++; return { proposal: { affordance: null, intent: 'x', check: null }, usage: {} }; }, async narrate(c) { calls++; seen = c; return { proposal: { narration: 'The evening goes on.', speaker: null, speech: [], choices: [], proposals: [], summary: 'The evening goes on.', ...reply }, usage: {} }; } };
const play = async (s, a, r = {}) => { reply = r; calls = 0; const x = await E.playTurn({ state: structuredClone(s), action: typeof a === 'string' ? { type: 'free', text: a } : a, narrator: dm, dice: diceRoller([10, 10, 10]) }); x.state = validateState(JSON.parse(JSON.stringify(x.state)), E.world); if (x.state.purse.coins) ok(coinTotal(x.state.purse.coins) === x.state.purse.bits, 'the coins add up'); return x; };
for (const [t, set, cover] of [['ya la cena esta paga con mi credito.', null, true], ['tengo 70 Olas de crédito con Relvin', 70, false], ['tengo 9 Mareas de crédito y la cena va con ese crédito', 90, true], ['dale, descuentamelas del credito', null, true], ['me quedan 82 Olas a mi favor', 82, false], ['I have 70 Bits of credit with Relvin', 70, false], ['the dinner is already paid from my credit', null, true], ['put it on my tab', null, true]]) { const r = readTabNote(t); ok(r && r.set === set && r.cover === cover, t + ' → ' + JSON.stringify(r)); }
for (const t of ['casi todo el credito es tuyo', '¿tengo crédito?', 'ya pagué el cuarto', 'Nell merece más crédito', 'gracias']) ok(!readTabNote(t)?.set && !readTabNote(t)?.cover, 'not about an account: ' + t);
ok(keeperBalance('La cuenta queda abierta con 82 Olas a tu favor.') === 82 && keeperBalance('Me debes 82 Olas.') === null && keeperBalance('Si dejas un Ancla, quedarían 82 Olas a tu favor.') === null, 'the keeper’s words');
ok(readDeposit('Le dejo 1 Ancla a cuenta para las próximas comidas') === 100 && !readDeposit('Mañana le dejo 1 Ancla a cuenta') && !readDeposit('Pago 5 Olas') && !readDeposit('¿Le dejo 1 Ancla a cuenta?'), 'coins on account');
for (const lang of ['en', 'es']) {
  const base = E.createState({ characterInput: CHARACTER, startId: 'goldwind', language: lang, origin: {}, epoch: epochAt(new Date('2026-12-19T22:00:00Z')) }), n = base.npcs[NELL];
  n.met = true; base.location = { placeId: n.placeId, siteId: n.siteId }; base.purse.bits = 5000;
  const inn = (await play(base, { type: 'choice', choiceId: 'shop:inn' })).state, id = inn.history.publicInn, name = inn.npcs[id].name[lang].split(' ')[0]; inn.npcs[id].met = true; inn.history.focus = id;
  const order = L(lang, 'Bring us two dinners, please.', 'Tráiganos dos cenas, por favor.'), wait = L(lang, '*I look around*', '*miro alrededor*'), serve = async s => { let r; for (let i = 0; i < 4; i++) { r = await play(s, wait); s = r.state; if (!s.table?.items.length) break; } return r; };
  // Left on account, in the player's words; it pays the next dinner, and the purse is not touched.
  const left = await play(inn, L(lang, 'I leave 1 Anchor on account for our next meals.', 'Le dejo 1 Ancla a cuenta para las próximas comidas.')); ok(left.state.purse.bits === 4900 && left.state.tabs?.[0].npc === id && left.state.tabs[0].bits === 100, lang + ' an account of 100: ' + JSON.stringify(left.state.tabs)); ok(E.playerView(left.state).credit[0].bits === 100, lang + ' shown to the player');
  const asked = await play(left.state, order); ok(/credit|crédito/.test(asked.response.narration) && asked.state.purse.bits === 4900, lang + ' said when ordering: ' + asked.response.narration);
  const cost = asked.state.table.items.reduce((a, d) => a + d.qty * d.price, 0), came = await serve(asked.state);
  ok(came.state.purse.bits === 4900 && came.state.tabs[0].bits === 100 - cost && came.response.delta.bits === 0 && came.response.narration.includes(L(lang, 'From your account with ', 'De tu cuenta con ') + name), lang + ' served from the account: ' + came.response.narration); ok(seen.credit?.accounts[0].bits !== undefined, lang + ' the GM knows');
  // The account runs out in the middle: the rest from the purse, and it says how much of each.
  const low = structuredClone(asked.state); low.tabs[0].bits = 5; const half = await serve(low); ok(!half.state.tabs && half.state.purse.bits === 4900 - (cost - 5) && /purse|bolsa/.test(half.response.narration), lang + ' the rest from the purse: ' + half.response.narration);
  // As it happened: a credit only the story knew, a dinner charged, and the aside.
  const charged = await serve((await play(inn, order)).state); ok(charged.state.purse.bits === 5000 - cost && !charged.state.tabs, lang + ' charged to the purse');
  const vain = await play(charged.state, L(lang, '(the dinner is already paid from my credit)', '(ya la cena esta paga con mi credito.)')); ok(calls === 0 && vain.state.purse.bits === 5000 - cost && /no credit|no tiene anotado/.test(vain.response.narration), lang + ' no empty promise: ' + vain.response.narration);
  const fixed = await play(vain.state, L(lang, `(I have 90 Bits of credit with ${name} and the dinner goes on that credit)`, `(tengo 90 Olas de crédito con ${name} y la cena va con ese crédito)`)); ok(calls === 0 && fixed.state.purse.bits === 5000 && fixed.state.tabs[0].bits === 90 - cost && fixed.state.time.elapsedMinutes === vain.state.time.elapsedMinutes, lang + ' the coins come back: ' + fixed.response.narration);
  const twice = await play(fixed.state, L(lang, '(the dinner goes on my credit)', '(la cena va con mi crédito)')); ok(twice.state.purse.bits === 5000 && twice.state.tabs[0].bits === 90 - cost, lang + ' never twice: ' + twice.response.narration);
  // Said beside something else, before the food comes.
  const beside = await play((await play(inn, order)).state, L(lang, '"Thank you!" (I have 80 Bits of credit with ' + name + ')', '"¡Gracias!" (tengo 80 Olas de crédito con ' + name + ')')); ok(beside.state.tabs?.[0].bits >= 80 - cost && beside.state.purse.bits === 5000, lang + ' beside a line: ' + beside.response.narration);
  // The keeper says the balance after being really paid: an account. Without a payment, only words.
  const says = { narration: L(lang, `${name} nods. "The account stays open with 82 Bits in your favor."`, `${name} asiente. «La cuenta queda abierta con 82 Olas a tu favor.»`), speaker: id, speech: [{ index: 0, npc: id }] };
  ok(!(await play(inn, L(lang, '"Good evening."', '"Buenas noches."'), says)).state.tabs, lang + ' words alone open nothing');
  const paid = structuredClone(inn); paid.history.outcomes = [{ turn: paid.history.turns, ...paid.location, text: { en: 'Resolved action: Pay; Actual coin change: -100 Bits', es: 'Pago; Cambio: -100 Olas' } }]; const opened = await play(paid, L(lang, '"Keep the account open."', '"Mantén la cuenta abierta."'), says); ok(opened.state.tabs?.[0].bits === 82 && opened.state.purse.bits === 5000, lang + ' after a real payment, an account: ' + opened.response.narration);
  const pick = async i => play(left.state, { type: 'choice', choiceId: i }), offered = E.affordances(left.state);
  for (const i of ['lodging:rent', 'meal:for:' + (offered.find(a => a.id.startsWith('meal:for:'))?.npc), 'rest:inn']) { const a = offered.find(x => x.id === i); ok(a?.available, lang + ' offered ' + i); if (a?.available) { const r = await pick(i); ok(r.state.purse.bits === 4900 && r.state.tabs[0].bits === 100 - a.price, lang + ' ' + i + ' from the account: ' + r.state.purse.bits + ' ' + JSON.stringify(r.state.tabs)); } }
  // Never what this keeper does not sell: a passage, a coat from the market, a coin handed over.
  for (const a of [offered.find(x => x.id === 'buy:goods:boots-harbor'), offered.find(x => x.kind === 'travel' && x.price > 0)]) if (a) { const r = await pick(a.id); ok(r.state.tabs?.[0].bits === 100 && r.state.purse.bits < 4900, lang + ' the purse pays ' + a.id + ' ' + r.state.purse.bits); }
  const gift = await play(left.state, L(lang, `*I give ${name} 5 Bits as a tip*`, `*le doy 5 Olas de propina a ${name}*`)); ok(gift.state.tabs?.[0].bits === 100, lang + ' a tip is not taken from it');
  const take = await play(left.state, { type: 'choice', choiceId: 'tab:take:' + id }); ok(take.state.purse.bits === 5000 && !take.state.tabs, lang + ' and back');
  for (const hurt of [t => { t.bits = -1; }, t => { t.power = 1; }, t => { delete t.name; }]) { const bad = structuredClone(left.state); hurt(bad.tabs[0]); let threw = false; try { validateState(bad, E.world); } catch { threw = true; } ok(threw, lang + ' refused'); }
}
console.log(counter.count + ' account assertions passed');
